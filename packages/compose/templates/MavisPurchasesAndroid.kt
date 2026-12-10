package mavis.generated

import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.ConsumeParams
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

/** The connection to Google Play Billing, and the purchase that waits for its answer. */
object MvPurchases {
    private var client: BillingClient? = null
    private var waiting: ((BillingResult, List<Purchase>?) -> Unit)? = null
    private val details = mutableMapOf<String, ProductDetails>()

    internal suspend fun ready(): BillingClient? {
        val activity = MvPermissions.activity ?: return null
        val known = client ?: BillingClient.newBuilder(activity.applicationContext)
            .setListener { result, purchases -> waiting?.invoke(result, purchases) }
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .build()
            .also { client = it }
        if (known.isReady) return known
        val connected = suspendCancellableCoroutine { continuation ->
            known.startConnection(object : BillingClientStateListener {
                override fun onBillingSetupFinished(result: BillingResult) {
                    if (continuation.isActive) continuation.resume(result.responseCode == BillingClient.BillingResponseCode.OK)
                }

                override fun onBillingServiceDisconnected() {
                    if (continuation.isActive) continuation.resume(false)
                }
            })
        }
        return if (connected) known else null
    }

    internal suspend fun product(id: String): ProductDetails? {
        details[id]?.let { return it }
        val billing = ready() ?: return null
        for (type in listOf(BillingClient.ProductType.INAPP, BillingClient.ProductType.SUBS)) {
            val params = QueryProductDetailsParams.newBuilder()
                .setProductList(listOf(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(type).build()))
                .build()
            val found = suspendCancellableCoroutine { continuation ->
                billing.queryProductDetailsAsync(params) { _, result ->
                    if (continuation.isActive) continuation.resume(result.productDetailsList.firstOrNull())
                }
            }
            if (found != null) {
                details[id] = found
                return found
            }
        }
        return null
    }

    internal suspend fun buy(product: ProductDetails): List<Purchase>? {
        val activity = MvPermissions.activity ?: return null
        val billing = ready() ?: return null
        val offer = product.subscriptionOfferDetails?.firstOrNull()?.offerToken
        val asked = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product)
            .apply { if (offer != null) setOfferToken(offer) }
            .build()
        return suspendCancellableCoroutine { continuation ->
            waiting = { result, purchases ->
                waiting = null
                if (continuation.isActive)
                    continuation.resume(if (result.responseCode == BillingClient.BillingResponseCode.OK) purchases.orEmpty() else null)
            }
            val launched = billing.launchBillingFlow(activity, BillingFlowParams.newBuilder().setProductDetailsParamsList(listOf(asked)).build())
            if (launched.responseCode != BillingClient.BillingResponseCode.OK) waiting?.invoke(launched, null)
        }
    }

    internal suspend fun owned(): List<Purchase> {
        val billing = ready() ?: return emptyList()
        return listOf(BillingClient.ProductType.INAPP, BillingClient.ProductType.SUBS).flatMap { type ->
            suspendCancellableCoroutine { continuation ->
                billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(type).build()) { _, purchases ->
                    if (continuation.isActive) continuation.resume(purchases)
                }
            }
        }
    }

    internal suspend fun settle(purchase: Purchase, consume: Boolean): Boolean {
        val billing = ready() ?: return false
        return suspendCancellableCoroutine { continuation ->
            if (consume)
                billing.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(purchase.purchaseToken).build()) { result, _ ->
                    if (continuation.isActive) continuation.resume(result.responseCode == BillingClient.BillingResponseCode.OK)
                }
            else if (purchase.isAcknowledged) continuation.resume(true)
            else
                billing.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(purchase.purchaseToken).build()) { result ->
                    if (continuation.isActive) continuation.resume(result.responseCode == BillingClient.BillingResponseCode.OK)
                }
        }
    }
}

/** The price of a product as the person's store writes it, or null. */
suspend fun productPrice(productId: String): String? {
    val product = MvPurchases.product(productId) ?: return null
    return product.oneTimePurchaseOfferDetails?.formattedPrice
        ?: product.subscriptionOfferDetails?.firstOrNull()?.pricingPhases?.pricingPhaseList?.firstOrNull()?.formattedPrice
}

/** Buys a product, and gives whether it was bought. */
suspend fun purchase(productId: String, consume: Boolean = false): Boolean {
    val product = MvPurchases.product(productId) ?: return false
    val bought = MvPurchases.buy(product)?.filter {
        productId in it.products && it.purchaseState == Purchase.PurchaseState.PURCHASED
    } ?: return false
    return bought.isNotEmpty() && bought.all { MvPurchases.settle(it, consume) }
}

/** Whether the person owns a product, or a subscription of it is active. */
suspend fun isPurchased(productId: String): Boolean =
    MvPurchases.owned().any { productId in it.products && it.purchaseState == Purchase.PurchaseState.PURCHASED }

/** Google Play keeps what was bought with the account: this gives whether it answered. */
suspend fun restorePurchases(): Boolean = MvPurchases.ready() != null

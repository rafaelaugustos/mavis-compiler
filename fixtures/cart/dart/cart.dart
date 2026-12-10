import 'package:mavis_compiler/mavis_compiler.dart';

class Item {
  String name;
  int price;
  int quantity;
  Item({required this.name, required this.price, required this.quantity});
}

class Cart extends Component {
  List<String> catalog = ['Tea', 'Milk', 'Bread'];
  List<Item> items = [];
  List<String> coupons = [];
  String code = '';
  List<String> get lines => mapIndexed(
    items,
    (item, index) => '${index + 1}. ${item.quantity} x ${item.name}',
  );
  bool get isEmpty => items.every((item) => item.quantity == 0);
  int get total =>
      items.fold<int>(0, (sum, item) => sum + (item.price * item.quantity));
  int get pieces => items.fold<int>(0, (count, item) => count + item.quantity);

  void add(String name) {
    final int at = items.indexWhere((item) => item.name == name);
    if (at == -1) {
      items = [
        ...items,
        ...[Item(name: name, price: name.length, quantity: 1)],
      ];
      return;
    }
    final List<Item> found = items.where((item) => item.name == name).toList();
    increase(found);
  }

  void increase(List<Item> found) {
    items = items
        .map(
          (item) => Item(
            name: item.name,
            price: item.price,
            quantity: (found.contains(item)
                ? (item.quantity + 1)
                : item.quantity),
          ),
        )
        .toList();
  }

  void dropFirst() {
    removeItems(items, 0, 1);
  }

  int units() {
    int count = 0;
    final int doubled = items
        .where((item) => item.quantity > 1)
        .toList()
        .length;
    count += items.length;
    if (doubled > 0) {
      count = count + doubled;
    }
    return count;
  }

  void redeem() {
    final String entered = code;
    if ((entered == '') || coupons.contains(entered)) {
      return;
    }
    List<String> next = [
      ...coupons,
      ...[entered],
    ];
    if (next.length > 2) {
      next = [entered];
    }
    coupons = next;
    code = '';
  }

  @override
  View build() => Stack(
    children: [
      Stack(
        axis: 'horizontal',
        children: [
          for (final name in catalog)
            Button(name, key: name, onClick: () => add(name)),
        ],
      ),
      if (isEmpty)
        Text('Nothing yet')
      else ...[
        for (final line in lines) Text(line, key: line),
        Text('${numberText(units())} units'),
        Text('${numberText(pieces)} pieces for ${numberText(total)}'),
        Button('Drop the first', onClick: dropFirst),
      ],
      Input(
        placeholder: 'Coupon',
        value: code,
        onChange: (value) => code = value,
      ),
      Button('Redeem', onClick: redeem),
      Text(
        '${coupons.length} coupons, ${numberText(coupons.indexOf('TEN') + 1)}',
      ),
    ],
  );
}

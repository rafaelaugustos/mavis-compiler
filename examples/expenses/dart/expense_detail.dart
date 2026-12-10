import 'package:mavis_compiler/mavis_compiler.dart';
import 'models.dart';

class ExpenseDetail extends Component {
  final int expenseId;
  final List<Expense> expenses;
  final void Function(Expense) onPay;
  final void Function(Expense) onEdit;
  ExpenseDetail({
    required this.expenseId,
    required this.expenses,
    required this.onPay,
    required this.onEdit,
  });

  @override
  View build() => Screen(
    children: [
      Toolbar(title: 'Expense details'),
      Column(
        style: Style(padding: 24),
        children: [
          for (final expense
              in expenses.where((entry) => entry.id == expenseId).toList())
            Column(
              key: expense.id,
              children: [
                Text(expense.title, style: Style(fontWeight: 600)),
                Text(fixed(expense.amount, 2)),
                Text(expense.isPaid ? 'Paid' : 'Still to pay'),
                Button('Edit amount', onClick: () => onEdit(expense)),
                if (!expense.isPaid)
                  Button('Mark as paid', onClick: () => onPay(expense)),
              ],
            ),
        ],
      ),
    ],
  );
}

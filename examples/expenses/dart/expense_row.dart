import 'package:mavis_compiler/mavis_compiler.dart';
import 'models.dart';

@Stylesheet('expense_row.css')
class ExpenseRow extends Component {
  final Expense expense;
  final void Function() onOpen;
  final void Function() onToggle;
  final void Function() onRemove;

  ExpenseRow({
    super.key,
    super.col,
    super.row,
    required this.expense,
    required this.onOpen,
    required this.onToggle,
    required this.onRemove,
  });

  @override
  View build() => Column(
    className: 'card',
    children: [
      Grid(
        columns: 'auto 1fr auto',
        children: [
          Box(
            col: 0,
            className: 'mark',
            children: [
              if (expense.isPaid)
                Icon(name: 'check-circle', className: 'icon paid')
              else
                Icon(name: 'circle', className: 'icon'),
            ],
          ),
          Button(expense.title, col: 1, className: 'title', onClick: onOpen),
          Text(fixed(expense.amount, 2), col: 2, className: 'amount'),
        ],
      ),
      Grid(
        columns: '1fr auto auto',
        className: 'actions',
        children: [
          Text(
            (expense.isPaid ? 'Paid' : 'Still to pay'),
            col: 0,
            className: 'status',
          ),
          Button(
            (expense.isPaid ? 'Undo' : 'Pay'),
            col: 1,
            className: 'action',
            onClick: onToggle,
          ),
          Button(
            'Remove',
            col: 2,
            className: 'action remove',
            onClick: onRemove,
          ),
        ],
      ),
    ],
  );
}

import 'package:mavis_compiler/mavis_compiler.dart';
import 'expense_row.dart';
import 'expense_detail.dart';
import 'expense_editor.dart';
import 'models.dart';

@Stylesheet('expenses.css')
class Expenses extends Component {
  List<Expense> expenses = [
    Expense(id: 1, title: 'Rent', amount: 950, isPaid: true),
    Expense(id: 2, title: 'Groceries', amount: 82.4, isPaid: false),
    Expense(id: 3, title: 'Train pass', amount: 49, isPaid: false),
  ];
  List<ExpenseRoute> path = [];
  int nextId = 4;
  String title = '';
  String amount = '';
  bool isAdding = false;
  bool onlyOpen = false;
  List<Expense> get shown =>
      expenses.where((expense) => !onlyOpen || !expense.isPaid).toList();
  double get total =>
      expenses.fold<double>(0, (sum, expense) => sum + expense.amount);
  double get open => expenses
      .where((expense) => !expense.isPaid)
      .fold<double>(0, (sum, expense) => sum + expense.amount);
  double get entered => parseNumber(amount);
  bool get canSave => (title.trim().isNotEmpty) && (entered > 0);

  void close() {
    title = '';
    amount = '';
    isAdding = false;
  }

  void save() {
    if (!canSave) {
      return;
    }
    expenses.add(
      Expense(id: nextId, title: title.trim(), amount: entered, isPaid: false),
    );
    nextId++;
    close();
  }

  void showExpense(String screen, Expense expense) {
    path.add(ExpenseRoute(screen: screen, expense: expense));
  }

  void goBack() {
    removeItems(path, -1, 1);
  }

  void saveAmount(Expense expense, double value) {
    expense.amount = value;
    goBack();
  }

  void remove(Expense expense) {
    final at = expenses.indexOf(expense);
    if (at != -1) {
      removeItems(expenses, at, 1);
    }
  }

  @override
  View build() => Navigation<ExpenseRoute>(
    path: path,
    onChange: (next) => path = next,
    children: [
      Screen(
        className: 'page',
        children: [
          Toolbar(
            title: 'Expenses',
            largeTitle: true,
            children: [
              if (isAdding)
                Action(action: 'close', placement: 'start', onClick: close),
              if (isAdding)
                Action(text: 'Save', placement: 'end', onClick: save)
              else
                Action(
                  action: 'add',
                  placement: 'end',
                  onClick: () => isAdding = true,
                ),
            ],
          ),
          Box(
            children: [
              Scroll(
                children: [
                  Column(
                    className: 'list',
                    children: [
                      Grid(
                        columns: '1fr auto',
                        className: 'filter',
                        children: [
                          Text(
                            'Only what is still to pay',
                            col: 0,
                            className: 'caption',
                          ),
                          Toggle(
                            col: 1,
                            checked: onlyOpen,
                            onChange: (value) => onlyOpen = value,
                          ),
                        ],
                      ),
                      if (shown.isEmpty)
                        Text('Nothing to show', className: 'empty'),
                      for (final expense in shown)
                        ExpenseRow(
                          key: expense.id,
                          expense: expense,
                          onOpen: () => showExpense('detail', expense),
                          onToggle: () => expense.isPaid = !expense.isPaid,
                          onRemove: () => remove(expense),
                        ),
                    ],
                  ),
                ],
              ),
              if (isAdding)
                Glass(
                  radius: 26,
                  className: 'composer',
                  style: Style(verticalAlignment: 'bottom'),
                  children: [
                    Column(
                      children: [
                        Input(
                          placeholder: 'What was it for?',
                          className: 'field',
                          value: title,
                          onChange: (value) => title = value,
                        ),
                        Input(
                          placeholder: 'How much?',
                          className: 'field',
                          value: amount,
                          onChange: (value) => amount = value,
                        ),
                        if (!canSave)
                          Text(
                            'A name and an amount above zero',
                            className: 'hint',
                          ),
                      ],
                    ),
                  ],
                )
              else
                Glass(
                  columns: 'auto auto',
                  className: 'totals',
                  style: Style(
                    verticalAlignment: 'bottom',
                    horizontalAlignment: 'center',
                  ),
                  children: [
                    Text(
                      '${fixed(total, 2)} in all',
                      col: 0,
                      className: 'figure',
                    ),
                    Text(
                      '${fixed(open, 2)} to pay',
                      col: 1,
                      className: 'figure due',
                    ),
                  ],
                ),
            ],
          ),
        ],
      ),
      for (final route in path)
        if (route.screen == 'detail')
          ExpenseDetail(
            expenseId: route.expense.id,
            expenses: expenses,
            onEdit: (expense) => showExpense('edit', expense),
            onPay: (expense) => expense.isPaid = true,
          )
        else
          ExpenseEditor(
            originalAmount: route.expense.amount,
            onSave: (value) => saveAmount(route.expense, value),
            onCancel: goBack,
          ),
    ],
  );
}

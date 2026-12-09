class Expense {
  final int id;
  final String title;
  double amount;
  bool isPaid;
  Expense({
    required this.id,
    required this.title,
    required this.amount,
    required this.isPaid,
  });
}

class ExpenseRoute {
  final String screen;
  final Expense expense;
  ExpenseRoute({required this.screen, required this.expense});
}

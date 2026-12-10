import 'package:mavis_compiler/mavis_compiler.dart';

class Ledger extends Component {
  String title = 'Ledger';
  List<int> amounts = [10, 25, 5];
  List<double> rates = [0.5];
  List<List<int>> rows = [
    [1, 2],
    [3, 4],
  ];
  bool isOpen = true;
  int visits = 0;
  bool get isLong => title.length > 5;
  int get entries => amounts.length + rates.length;

  void copy() {
    rates = amounts.map((value) => value.toDouble()).toList();
  }

  @override
  void observe() {
    watch(() => isOpen, (value, _) {
      if (value) {
        visits++;
      }
    });
  }

  @override
  View build() => isOpen
      ? Stack(
          children: [
            Text(isLong ? '$title, in full' : title),
            Text('${numberText(entries)} entries, $visits visits'),
            for (final amount in amounts) Text('Amount ${numberText(amount)}'),
            for (final (position, amount) in amounts.indexed)
              Text('$position: ${numberText(amount)}', key: amount),
            for (final row in rows)
              Stack(
                axis: 'horizontal',
                children: [
                  for (final cell in row) Text(numberText(cell), key: cell),
                ],
              ),
            Button('Copy', onClick: copy),
            Button('Close', onClick: () => isOpen = false),
          ],
        )
      : Button('Open', onClick: () => isOpen = true);
}

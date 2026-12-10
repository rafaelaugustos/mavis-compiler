import 'package:mavis_compiler/mavis_compiler.dart';

class Tip extends Component {
  String bill = '';
  int percent = 15;
  int people = 2;
  double get amount => parseNumber(bill);
  bool get isValid => ((bill.trim() != '') && !amount.isNaN) && (amount > 0);
  double get tip => (amount * percent.toDouble()) / 100;
  double get each => (amount + tip) / people.toDouble();

  void join() {
    people++;
  }

  void leave() {
    if (people > 1) {
      people--;
    }
  }

  @override
  View build() => Stack(
    children: [
      Input(
        placeholder: 'Bill',
        value: bill,
        onChange: (value) => bill = value,
      ),
      Stack(
        axis: 'horizontal',
        children: [
          Button('10%', onClick: () => percent = 10),
          Button('15%', onClick: () => percent = 15),
          Button('20%', onClick: () => percent = 20),
        ],
      ),
      Stack(
        axis: 'horizontal',
        children: [
          Button('-', onClick: leave),
          Text('$people people'),
          Button('+', onClick: join),
        ],
      ),
      if (isValid)
        Stack(
          children: [
            Text('Bill as read: ${numberText(amount)}'),
            Text('Tip ${fixed(tip, 2)} at $percent%'),
            Text(
              'Each pays ${fixed(each, 2)}, or ${numberText(ceilNumber(each))} rounded up',
            ),
            Text(
              'Off by ${fixed((roundNumber(each) - each).abs(), 2)} from the nearest whole',
            ),
          ],
        )
      else
        Text('Enter the bill'),
    ],
  );
}

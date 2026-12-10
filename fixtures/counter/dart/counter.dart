import 'package:mavis_compiler/mavis_compiler.dart';

class Counter extends Component {
  int count = 0;

  void increment() {
    count++;
  }

  @override
  View build() => Column(
    children: [
      Text('Count: $count'),
      Button('Increment', onClick: increment),
    ],
  );
}

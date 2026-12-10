import 'package:mavis_compiler/mavis_compiler.dart';

class Scoreboard extends Component {
  String title = 'Scoreboard';
  int home = 0;
  int away = 0;

  void reset() {
    home = 0;
    away = 0;
  }

  @override
  View build() => Stack(
    children: [
      Text(title),
      Text('Total: ${numberText(home + away)}'),
      Stack(
        axis: 'horizontal',
        children: [
          Button('Home $home', onClick: () => home++),
          Button('Away $away', onClick: () => away++),
        ],
      ),
      Button('Reset', onClick: reset),
    ],
  );
}

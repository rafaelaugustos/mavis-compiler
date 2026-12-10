import 'package:mavis_compiler/mavis_compiler.dart';

class Tally extends Component {
  int score = 0;
  int best = 0;
  int moves = 0;
  String trend = 'Steady';
  String banner = '';
  bool get isWinning => score >= 3;

  void announce() {
    banner = (isWinning ? 'You are winning' : 'Keep going');
  }

  @override
  void observe() {
    watch(() => score, (value, previous) {
      moves++;
      trend = ((value > previous) ? 'Up' : 'Down');
      if (value > best) {
        best = value;
      }
    });
    watch(() => isWinning, (_, _) => announce(), immediate: true);
    watch(() => moves >= 10, (isOver, _) {
      if (isOver) {
        score = 0;
      }
    });
  }

  @override
  View build() => Stack(
    children: [
      Text(banner),
      Text('Score: $score (best $best)'),
      Text('$trend after $moves moves'),
      Stack(
        axis: 'horizontal',
        children: [
          Button('Lose', onClick: () => score--),
          Button('Win', onClick: () => score++),
        ],
      ),
    ],
  );
}

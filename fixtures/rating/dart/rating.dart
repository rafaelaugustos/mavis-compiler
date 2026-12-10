import 'package:mavis_compiler/mavis_compiler.dart';

class Rating extends Component {
  int stars = 5;
  int rating = 3;
  List<int> history = [];
  int votes = 0;

  void rate(int value) {
    rating = value;
    history.add(value);
  }

  String symbol(int position) {
    return ((position <= rating) ? '★' : '☆');
  }

  @override
  void observe() {
    watch(() => history, (_, _) => votes = history.length);
  }

  @override
  View build() => Stack(
    children: [
      Stack(
        axis: 'horizontal',
        children: [
          for (final star in range(stars))
            Button(symbol(star), key: star, onClick: () => rate(star)),
        ],
      ),
      for (final (index, step) in range(3).indexed)
        Text('Step ${numberText(step)} comes at $index'),
      Text('$rating of $stars, after $votes votes'),
      Button('More stars', onClick: () => stars++),
    ],
  );
}

import 'package:mavis_compiler/mavis_compiler.dart';

class Guests extends Component {
  List<String> guests = [];
  List<String> waiting = ['Ana', 'Bruno', 'Clara'];
  List<int> tables = [2, 4, 6];
  int get count => guests.length;
  bool get isEmpty => count == 0;

  void invite() {
    guests.add('Guest ${count + 1}');
  }

  void clear() {
    guests = [];
  }

  @override
  View build() => Stack(
    children: [
      if (isEmpty)
        Text('Nobody yet')
      else ...[
        Text('${numberText(count)} invited'),
        for (final (index, guest) in guests.indexed)
          Text('${numberText(index + 1)}. $guest', key: index),
      ],
      Button('Invite', onClick: invite),
      Button('Clear', onClick: clear),
      for (final name in waiting)
        Stack(
          key: name,
          axis: 'horizontal',
          children: [
            Text(name),
            Button('Seat', onClick: () => guests.add(name)),
          ],
        ),
      for (final (position, seats) in tables.indexed)
        if (position == 0)
          Text('Smallest table: ${numberText(seats)}')
        else
          Text('Table for ${numberText(seats)}'),
    ],
  );
}

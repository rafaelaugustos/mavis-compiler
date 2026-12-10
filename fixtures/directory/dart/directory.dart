import 'package:mavis_compiler/mavis_compiler.dart';

class Directory extends Component {
  String query = '';
  List<String> people = ['Ana Lima', 'Bruno Reis', 'Carla Nunes', 'ana paula'];
  String get wanted => query.trim().toLowerCase();
  List<String> get found =>
      people.where((name) => name.toLowerCase().contains(wanted)).toList();
  int get first => found.where((name) => name.startsWith('A')).toList().length;

  void add() {
    final String name = query.trim();
    if ((name == '') || people.contains(name)) {
      return;
    }
    people.add(name);
    query = '';
  }

  @override
  View build() => Stack(
    children: [
      Input(
        placeholder: 'Search or add',
        value: query,
        onChange: (value) => query = value,
      ),
      Text('${found.length} of ${people.length}, ${numberText(first)} under A'),
      if (query.endsWith(' ')) Text('The space at the end is ignored'),
      for (final name in found)
        Text((name.contains('ana') ? name.toUpperCase() : name), key: name),
      Button('Add', onClick: add),
    ],
  );
}

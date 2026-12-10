import 'package:mavis_compiler/mavis_compiler.dart';
import 'checklist_item.dart';
import 'checklist_summary.dart';

class Item {
  int id;
  String title;
  bool done;
  Item({required this.id, required this.title, required this.done});
}

class Checklist extends Component {
  List<Item> items = [
    Item(id: 1, title: 'Passport', done: false),
    Item(id: 2, title: 'Tickets', done: true),
  ];
  String draft = '';
  int nextId = 3;
  int renames = 0;
  List<String> get titles => items.map((item) => item.title).toList();
  int get left => items.where((item) => !item.done).toList().length;

  void add() {
    if (draft == '') {
      return;
    }
    items.add(Item(id: nextId, title: draft, done: false));
    nextId++;
    draft = '';
  }

  void rename(Item item, String title) {
    item.title = title;
    renames++;
  }

  void remove(Item item) {
    final int at = items.indexOf(item);
    if (at != -1) {
      removeItems(items, at, 1);
    }
  }

  void clear() {
    items = [];
  }

  @override
  View build() => Stack(
    children: [
      ChecklistSummary(
        title: 'Packing',
        titles: titles,
        left: left,
        total: items.length,
        renames: renames,
        onClear: clear,
      ),
      for (final (index, item) in items.indexed)
        ChecklistItem(
          key: item.id,
          position: index + 1,
          title: item.title,
          done: item.done,
          onToggle: (done) => item.done = done,
          onRename: (title) => rename(item, title),
          onRemove: () => remove(item),
        ),
      Input(
        placeholder: 'Add an item',
        value: draft,
        onChange: (value) => draft = value,
      ),
      Button('Add', onClick: add),
    ],
  );
}

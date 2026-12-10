import 'package:mavis_compiler/mavis_compiler.dart';

class Todo {
  int id;
  String title;
  bool done;
  Todo({required this.id, required this.title, required this.done});
}

class Todos extends Component {
  List<Todo> todos = [];
  String draft = '';
  int nextId = 1;
  bool hideDone = false;
  int get remaining => todos.where((todo) => !todo.done).toList().length;
  List<Todo> get visible =>
      todos.where((todo) => !(hideDone && todo.done)).toList();

  void add() {
    final String title = draft;
    if (title == '') {
      return;
    }
    todos.add(Todo(id: nextId, title: title, done: false));
    nextId++;
    draft = '';
  }

  void toggle(Todo todo) {
    todo.done = !todo.done;
  }

  void remove(Todo todo) {
    final int index = todos.indexOf(todo);
    if (index != -1) {
      removeItems(todos, index, 1);
    }
  }

  void clearDone() {
    todos = todos.where((todo) => !todo.done).toList();
  }

  String summary(int count) {
    if (count == 0) {
      return 'All done';
    }
    return ((count == 1) ? '1 task left' : '$count tasks left');
  }

  @override
  View build() => Stack(
    children: [
      Input(
        placeholder: 'What needs doing?',
        value: draft,
        onChange: (value) => draft = value,
      ),
      Button('Add', onClick: add),
      Text(summary(remaining)),
      Toggle(checked: hideDone, onChange: (value) => hideDone = value),
      for (final todo in visible)
        Stack(
          key: todo.id,
          axis: 'horizontal',
          children: [
            Text(todo.title),
            Button((todo.done ? 'Undo' : 'Done'), onClick: () => toggle(todo)),
            Button('Remove', onClick: () => remove(todo)),
          ],
        ),
      if (todos.any((todo) => todo.done))
        Button('Clear done', onClick: clearDone),
    ],
  );
}

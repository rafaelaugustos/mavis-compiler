import 'package:mavis_compiler/mavis_compiler.dart';
import 'task_row.dart';
import 'models.dart';

@Stylesheet('app.css')
class App extends Component {
  List<Task> tasks = [
    Task(id: 1, title: 'Read lib/app.dart', isDone: true),
    Task(id: 2, title: 'Change something in it', isDone: false),
    Task(id: 3, title: 'Build it again', isDone: false),
  ];
  int nextId = 4;
  String draft = '';
  int get left => tasks.where((task) => !task.isDone).toList().length;
  bool get canAdd => draft.trim().length > 0;

  void add() {
    if (!canAdd) {
      return;
    }
    tasks.add(Task(id: nextId, title: draft.trim(), isDone: false));
    nextId++;
    draft = '';
  }

  void clear() {
    tasks = tasks.where((task) => !task.isDone).toList();
  }

  @override
  View build() => Navigation(
    children: [
      Screen(
        children: [
          Toolbar(
            title: '__TITLE__',
            children: [
              if (left < tasks.length)
                Action(text: 'Clear', placement: 'end', onClick: clear),
            ],
          ),
          Box(
            children: [
              Scroll(
                children: [
                  Column(
                    className: 'list',
                    children: [
                      Text(
                        ((left == 0)
                            ? 'Nothing left to do'
                            : '${numberText(left)} to do'),
                        className: 'count',
                      ),
                      for (final task in tasks)
                        TaskRow(
                          key: task.id,
                          task: task,
                          onToggle: () => task.isDone = !task.isDone,
                        ),
                    ],
                  ),
                ],
              ),
              Glass(
                columns: '1fr auto',
                radius: 26,
                className: 'composer',
                style: Style(verticalAlignment: 'bottom'),
                children: [
                  Input(
                    col: 0,
                    placeholder: 'Something to do',
                    className: 'field',
                    value: draft,
                    onChange: (value) => draft = value,
                  ),
                  Button('Add', col: 1, className: 'add', onClick: add),
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  );
}

import 'package:mavis_compiler/mavis_compiler.dart';
import 'models.dart';

@Stylesheet('task_row.css')
class TaskRow extends Component {
  final Task task;
  final void Function() onToggle;

  TaskRow({
    super.key,
    super.col,
    super.row,
    required this.task,
    required this.onToggle,
  });

  @override
  View build() => Grid(
    columns: 'auto 1fr auto',
    className: 'row',
    children: [
      Box(
        col: 0,
        className: 'mark',
        children: [
          if (task.isDone)
            Icon(name: 'check-circle', className: 'icon done')
          else
            Icon(name: 'circle', className: 'icon'),
        ],
      ),
      Text(task.title, col: 1, className: 'title'),
      Button(
        (task.isDone ? 'Undo' : 'Done'),
        col: 2,
        className: 'action',
        onClick: onToggle,
      ),
    ],
  );
}

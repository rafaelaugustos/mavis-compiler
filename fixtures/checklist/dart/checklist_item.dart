import 'package:mavis_compiler/mavis_compiler.dart';

class ChecklistItem extends Component {
  final int position;
  final String title;
  final bool done;
  final void Function(bool done) onToggle;
  final void Function(String title) onRename;
  final void Function() onRemove;

  ChecklistItem({
    super.key,
    super.col,
    super.row,
    required this.position,
    required this.title,
    required this.done,
    required this.onToggle,
    required this.onRename,
    required this.onRemove,
  });
  bool isEditing = false;
  String draft = '';

  void edit() {
    draft = title;
    isEditing = true;
  }

  void save() {
    isEditing = false;
    if (draft != title) {
      onRename(draft);
    }
  }

  @override
  View build() => Stack(
    axis: 'horizontal',
    children: [
      Text('$position.'),
      if (isEditing) ...[
        Input(
          placeholder: 'Title',
          value: draft,
          onChange: (value) => draft = value,
        ),
        Button('Save', onClick: save),
      ] else ...[
        Text(title),
        Button((done ? 'Undo' : 'Done'), onClick: () => onToggle(!done)),
        Button('Edit', onClick: edit),
        Button('Remove', onClick: onRemove),
      ],
    ],
  );
}

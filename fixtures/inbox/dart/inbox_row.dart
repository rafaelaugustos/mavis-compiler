import 'package:mavis_compiler/mavis_compiler.dart';
import 'models.dart';

class InboxRow extends Component {
  final Message message;
  final void Function(Message message) onOpen;
  final void Function(Message message) onArchive;

  InboxRow({
    super.key,
    super.col,
    super.row,
    required this.message,
    required this.onOpen,
    required this.onArchive,
  });
  double get minutes => message.words.toDouble() / 200;

  @override
  View build() => Stack(
    axis: 'horizontal',
    children: [
      if (!message.sender.isKnown) Text('?'),
      Text(message.sender.name),
      Text(message.subject),
      if (minutes > 1) Text('Long read'),
      Toggle(
        checked: message.isRead,
        onChange: (value) => message.isRead = value,
      ),
      Button('Open', onClick: () => onOpen(message)),
      Button('Archive', onClick: () => onArchive(message)),
    ],
  );
}

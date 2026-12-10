import 'package:mavis_compiler/mavis_compiler.dart';
import 'inbox_row.dart';
import 'models.dart';

class Inbox extends Component {
  Sender ana = Sender(name: 'Ana', isKnown: true);
  List<Message> messages = [
    Message(
      id: 1,
      sender: Sender(name: 'Ana', isKnown: true),
      subject: 'Lunch on Friday',
      words: 40,
      isRead: false,
    ),
    Message(
      id: 2,
      sender: Sender(name: 'Billing', isKnown: false),
      subject: 'Your invoice',
      words: 320,
      isRead: true,
    ),
  ];
  List<Message> archived = [];
  int next = 3;
  int get unread =>
      messages.where((message) => !message.isRead).toList().length;

  void open(Message message) {
    message.isRead = true;
  }

  void archive(Message message) {
    messages = messages.where((other) => other != message).toList();
    archived = [
      ...archived,
      ...[message],
    ];
  }

  void receive() {
    messages.add(
      Message(
        id: next,
        sender: ana,
        subject: 'Message $next',
        words: next * 90,
        isRead: false,
      ),
    );
    next++;
  }

  @override
  View build() => Stack(
    children: [
      Text('${numberText(unread)} unread, ${archived.length} archived'),
      for (final message in messages)
        InboxRow(
          key: message.id,
          message: message,
          onOpen: (message) => open(message),
          onArchive: (event) => archive(event),
        ),
      Button('Receive', onClick: receive),
    ],
  );
}

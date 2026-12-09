class Sender {
  String name;
  bool isKnown;
  Sender({required this.name, required this.isKnown});
}

class Message {
  int id;
  Sender sender;
  String subject;
  int words;
  bool isRead;
  Message({
    required this.id,
    required this.sender,
    required this.subject,
    required this.words,
    required this.isRead,
  });
}

import 'package:mavis_compiler/mavis_compiler.dart';

class Book {
  final String title;
  bool read;
  Book({required this.title, required this.read});
}

class ReadingList extends Component {
  List<Book> books = stored('books', [Book(title: 'Dune', read: false)]);
  String filter = stored('filter', 'All');
  List<Book> get visible =>
      books.where((book) => filter == 'All' || !book.read).toList();
  bool adding = false;
  String draft = '';
  bool removing = false;
  String selected = '';

  void add() {
    draft = '';
    adding = true;
  }

  void save() {
    final title = draft.trim();
    if (title.isEmpty || books.any((book) => book.title == title)) return;
    books.add(Book(title: title, read: false));
    adding = false;
  }

  void ask(String title) {
    selected = title;
    removing = true;
  }

  void remove() {
    books = books.where((book) => book.title != selected).toList();
  }

  @override
  View build() => Navigation(
    children: [
      Screen(
        children: [
          Toolbar(
            title: 'Reading list',
            children: [Action(text: 'Add', placement: 'end', onClick: add)],
          ),
          Grid(
            rows: 'auto 1fr',
            children: [
              Picker(
                row: 0,
                label: 'Show books',
                value: filter,
                onChange: (value) => filter = value,
                options: ['All', 'Unread'],
              ),
              ListView(
                row: 1,
                children: [
                  for (final book in visible)
                    Row(
                      key: book.title,
                      children: [
                        Text(book.title),
                        Button(
                          book.read ? 'Mark unread' : 'Mark read',
                          onClick: () => book.read = !book.read,
                        ),
                        Button('Remove', onClick: () => ask(book.title)),
                      ],
                    ),
                ],
              ),
            ],
          ),
          Sheet(
            open: adding,
            onChange: (open) => adding = open,
            children: [
              Screen(
                children: [
                  Toolbar(title: 'New book'),
                  Column(
                    children: [
                      Input(
                        value: draft,
                        onChange: (value) => draft = value,
                        placeholder: 'Book title',
                      ),
                      Button('Save', onClick: save),
                      Button('Cancel', onClick: () => adding = false),
                    ],
                  ),
                ],
              ),
            ],
          ),
          Alert(
            open: removing,
            onChange: (open) => removing = open,
            title: 'Remove book?',
            message: selected,
            confirmText: 'Delete',
            onConfirm: remove,
          ),
        ],
      ),
    ],
  );
}

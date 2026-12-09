import 'package:typewing/typewing.dart';

class Book {
  final String id;
  final String title;
  final double price;
  Book({required this.id, required this.title, required this.price});
}

class Draft {
  String title;
  Draft({required this.title});
}

class Catalog extends Component {
  final String endpoint = 'http://localhost:8787/books';
  List<Book> books = [];
  List<String> path = [];
  String query = '';
  int revision = 0;
  int createCount = 0;
  int editCount = 0;
  int deleteCount = 0;
  bool loading = false;
  bool writing = false;
  String loadError = '';
  String writeError = '';
  String titleError = '';
  Draft newBook = Draft(title: '');
  bool creating = false;
  String createError = '';
  String newTitleError = '';
  Draft draft = Draft(title: '');
  void startRead() {
    loading = true;
    loadError = '';
  }

  void readFailed(String message) {
    loading = false;
    loadError = message;
  }

  void startCreate() {
    creating = true;
    createError = '';
    newTitleError = '';
  }

  void createFailed(String message) {
    creating = false;
    createError = message;
  }

  void newFieldError(String field, String message) {
    if (field == 'title') newTitleError = message;
  }

  void created() {
    creating = false;
    newBook.title = '';
    revision++;
  }

  void submitNew() {
    if (!creating) createCount++;
  }

  void submitEdit() {
    if (!writing) editCount++;
  }

  void startWrite() {
    writing = true;
    writeError = '';
    titleError = '';
  }

  void writeFailed(String message) {
    writing = false;
    writeError = message;
  }

  void fieldError(String field, String message) {
    if (field == 'title') titleError = message;
  }

  void saved() {
    writing = false;
    path = [];
    draft.title = '';
    revision++;
  }

  void open(Book book) {
    writing = false;
    draft.title = book.title;
    writeError = '';
    titleError = '';
    path.add(book.id);
  }

  @override
  View build() => Navigation<String>(
    path: path,
    onChange: (value) => path = value,
    children: [
      Screen(
        children: [
          Toolbar(
            title: 'Books',
            children: [Action(action: 'refresh', onClick: () => revision++)],
          ),
          Search(
            value: query,
            onChange: (value) => query = value,
            placeholder: 'Search books',
          ),
          Request<List<Book>>(
            value: books,
            onChange: (value) => books = value,
            url: endpoint,
            query: query,
            trigger: revision,
            refreshable: true,
            onStart: startRead,
            onSuccess: () => loading = false,
            onError: readFailed,
          ),
          Request(
            method: 'POST',
            url: endpoint,
            body: newBook,
            trigger: createCount,
            onStart: startCreate,
            onSuccess: created,
            onError: createFailed,
            onFieldError: newFieldError,
          ),
          Form(
            children: [
              Section(
                title: 'Catalog',
                children: [
                  if (loading) Progress(label: 'Loading books'),
                  if (loadError.isNotEmpty) Text(loadError),
                  if (loadError.isNotEmpty)
                    Button('Try again', onClick: () => revision++),
                  for (final book in books)
                    Button(book.title, key: book.id, onClick: () => open(book)),
                ],
              ),
              Section(
                title: 'Add a book',
                children: [
                  Input(
                    value: newBook.title,
                    onChange: (value) => newBook.title = value,
                    placeholder: 'Title',
                    error: newTitleError,
                    submitLabel: 'send',
                    onSubmit: submitNew,
                  ),
                  Button('Create', disabled: creating, onClick: submitNew),
                  Text(createError),
                ],
              ),
            ],
          ),
        ],
      ),
      for (final id in path)
        Screen(
          key: id,
          children: [
            Toolbar(title: 'Edit book'),
            Request(
              method: 'PATCH',
              url: '$endpoint/$id',
              body: draft,
              trigger: editCount,
              onStart: startWrite,
              onSuccess: saved,
              onError: writeFailed,
              onFieldError: fieldError,
            ),
            Request(
              method: 'DELETE',
              url: '$endpoint/$id',
              trigger: deleteCount,
              onStart: startWrite,
              onSuccess: saved,
              onError: writeFailed,
            ),
            Form(
              children: [
                Section(
                  title: 'Book',
                  children: [
                    Input(
                      value: draft.title,
                      onChange: (value) => draft.title = value,
                      placeholder: 'Title',
                      error: titleError,
                      submitLabel: 'done',
                      onSubmit: submitEdit,
                    ),
                    Button('Save', disabled: writing, onClick: submitEdit),
                    Button(
                      'Delete',
                      disabled: writing,
                      onClick: () => deleteCount++,
                    ),
                    Text(writeError),
                  ],
                ),
              ],
            ),
          ],
        ),
    ],
  );
}

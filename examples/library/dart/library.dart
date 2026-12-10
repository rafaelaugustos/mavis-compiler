import 'package:mavis_compiler/mavis_compiler.dart';

class Library extends Component {
  String tab = 'books';
  List<String> books = [
    'Dune',
    'Foundation',
    'Frankenstein',
    'Emma',
    'Dracula',
    'Kindred',
    'Persuasion',
    'Jane Eyre',
    'Rebecca',
    'Heidi',
    'The Hobbit',
    'Middlemarch',
    'Treasure Island',
    'White Fang',
    'Little Women',
    'Don Quixote',
    'The Time Machine',
    'Moby Dick',
    'Oliver Twist',
    'Black Beauty',
  ];
  List<String> path = [];
  List<String> journal = [];
  String query = '';
  List<String> get results => books
      .where((book) => book.toLowerCase().contains(query.trim().toLowerCase()))
      .toList();
  String draft = '';
  String saved = '';
  bool get unchanged => draft.trim().isEmpty || draft == saved;
  String due = '2028-02-29';
  String cover =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOQLLUHAAF4AM4UoRlHAAAAAElFTkSuQmCC';
  void save() {
    saved = draft;
  }

  @override
  View build() => Tabs(
    value: tab,
    onChange: (value) => tab = value,
    children: [
      Tab(
        id: 'books',
        title: 'Books',
        icon: 'bookmark',
        children: [
          Navigation(
            path: path,
            onChange: (value) => path = value,
            children: [
              Screen(
                children: [
                  Toolbar(title: 'Library'),
                  Search(
                    value: query,
                    onChange: (value) => query = value,
                    placeholder: 'Search books',
                  ),
                  ListView(
                    children: [
                      for (final book in results)
                        Button(book, key: book, onClick: () => path.add(book)),
                    ],
                  ),
                ],
              ),
              for (final book in path)
                Screen(
                  key: book,
                  children: [
                    Toolbar(title: book),
                    Column(
                      children: [
                        Image(
                          src: '../assets/cover.png',
                          alt: 'Book cover',
                          style: Style(width: 96, height: 96),
                        ),
                        Text(book),
                      ],
                    ),
                  ],
                ),
            ],
          ),
        ],
      ),
      Tab(
        id: 'journal',
        title: 'Journal',
        icon: 'edit',
        children: [
          Navigation(
            path: journal,
            onChange: (value) => journal = value,
            children: [
              Screen(
                children: [
                  Toolbar(title: 'Reading journal'),
                  Column(
                    children: [
                      Text(saved),
                      Button('Edit note', onClick: () => journal.add('Note')),
                    ],
                  ),
                ],
              ),
              for (final page in journal)
                Screen(
                  key: page,
                  children: [
                    Toolbar(
                      title: page,
                      children: [
                        Action(
                          text: 'Save note',
                          disabled: unchanged,
                          onClick: save,
                        ),
                      ],
                    ),
                    Column(
                      children: [
                        TextArea(
                          value: draft,
                          onChange: (value) => draft = value,
                          placeholder: 'Reading notes',
                        ),
                        DatePicker(
                          value: due,
                          onChange: (value) => due = value,
                          label: 'Due date',
                        ),
                        Button('Save', disabled: unchanged, onClick: save),
                        Image(
                          src: cover,
                          alt: 'Cover preview',
                          fit: 'cover',
                          style: Style(width: 32, height: 32),
                        ),
                      ],
                    ),
                  ],
                ),
            ],
          ),
        ],
      ),
    ],
  );
}

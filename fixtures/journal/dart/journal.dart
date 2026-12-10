import 'package:mavis_compiler/mavis_compiler.dart';

@Stylesheet('journal.css')
class Journal extends Component {
  List<String> entries = ['Morning run', 'Called the bank'];
  String draft = '';
  bool isOpen = true;

  void add() {
    final String written = draft.trim();
    if (written.length == 0) {
      return;
    }
    entries.add(written);
    draft = '';
  }

  @override
  View build() => Navigation(
    children: [
      Screen(
        className: 'page',
        children: [
          Toolbar(
            title: 'Journal',
            largeTitle: true,
            children: [
              Action(
                action: 'close',
                placement: 'start',
                text: 'Close',
                onClick: () => isOpen = false,
              ),
              if (entries.length > 0)
                Action(
                  text: 'Clear',
                  placement: 'end',
                  onClick: () => entries = [],
                ),
              Action(
                icon: 'edit',
                placement: 'end',
                text: 'Write',
                onClick: add,
              ),
            ],
          ),
          Grid(
            children: [
              Scroll(
                children: [
                  Stack(
                    className: 'list',
                    children: [
                      if (!isOpen) Text('Closed for today', className: 'note'),
                      for (final entry in entries)
                        Grid(
                          columns: 'auto 1fr',
                          className: 'entry',
                          children: [
                            Icon(col: 0, name: 'bookmark', className: 'mark'),
                            Text(entry, col: 1, style: Style(textWrap: true)),
                          ],
                        ),
                    ],
                  ),
                ],
              ),
              GlassGroup(
                columns: '1fr auto',
                className: 'composer',
                style: Style(verticalAlignment: 'bottom'),
                children: [
                  Glass(
                    col: 0,
                    className: 'field',
                    children: [
                      Input(
                        placeholder: 'What happened?',
                        value: draft,
                        onChange: (value) => draft = value,
                      ),
                    ],
                  ),
                  Glass(
                    col: 1,
                    tint: '#007aff',
                    interactive: true,
                    className: 'send',
                    children: [Button('Add', className: 'add', onClick: add)],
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

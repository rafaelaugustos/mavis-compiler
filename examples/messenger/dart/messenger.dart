import 'package:mavis_compiler/mavis_compiler.dart';

class Message {
  final String id, text, avatar;
  Message({required this.id, required this.text, required this.avatar});
}

class Messenger extends Component {
  List<String> path = [];
  List<Message> messages = [
    Message(id: '1', text: 'Morning!', avatar: '../assets/mara.png'),
    Message(
      id: '2',
      text: 'Did the parcel arrive?',
      avatar: '../assets/jules.png',
    ),
    Message(
      id: '3',
      text: 'Yes, I left it at the studio.',
      avatar: '../assets/mara.png',
    ),
    Message(
      id: '4',
      text: 'Thanks. I will pick it up after lunch.',
      avatar: '../assets/jules.png',
    ),
    Message(id: '5', text: 'See you there.', avatar: '../assets/mara.png'),
    Message(
      id: '6',
      text: 'The side door is open.',
      avatar: '../assets/jules.png',
    ),
    Message(id: '7', text: 'Perfect.', avatar: '../assets/mara.png'),
    Message(id: '8', text: 'On my way.', avatar: '../assets/jules.png'),
  ];
  String draft = '', error = '';
  bool focused = false, loaded = false;
  int revision = 0, sequence = 0;
  void loadEarlier() {
    request<List<Message>>(
      'http://localhost:8788/history',
      onData: (older) {
        messages = [...older, ...messages];
        loaded = true;
      },
      onStart: () => error = '',
      onError: (message) => error = message,
    );
  }

  void send() {
    sequence++;
    messages.add(
      Message(id: 'out-$sequence', text: draft, avatar: '../assets/jules.png'),
    );
    draft = '';
    focused = false;
  }

  @override
  View build() => Navigation<String>(
    path: path,
    onChange: (v) => path = v,
    children: [
      Screen(
        children: [
          Toolbar(title: 'Inbox'),
          Pressable(
            accessibilityLabel: 'Open Studio chat',
            style: Style(verticalAlignment: 'top', padding: 12),
            onClick: () => path.add('Studio'),
            children: [
              Row(
                children: [
                  Image(
                    src: '../assets/mara.png',
                    style: Style(width: 40, height: 40),
                  ),
                  Column(
                    style: Style(paddingLeft: 12),
                    children: [Text('Studio'), Text('Open conversation')],
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
      for (final room in path)
        Screen(
          key: room,
          children: [
            Toolbar(
              title: room,
              children: [
                Action(text: 'Earlier', disabled: loaded, onClick: loadEarlier),
                Action(text: 'Pinned', onClick: () => revision++),
              ],
            ),
            Grid(
              rows: '*,auto,auto',
              children: [
                ListView(
                  row: 0,
                  initialAnchor: 'end',
                  followEnd: true,
                  scrollTo: revision > 0 ? '3' : '',
                  scrollAlign: 'center',
                  scrollTrigger: revision,
                  children: [
                    for (final item in messages)
                      Row(
                        key: item.id,
                        style: Style(padding: 8),
                        children: [
                          Image(
                            src: item.avatar,
                            assets: [
                              '../assets/mara.png',
                              '../assets/jules.png',
                            ],
                            style: Style(width: 32, height: 32),
                          ),
                          Text(
                            item.text,
                            style: Style(
                              maxWidth: '83%',
                              textWrap: true,
                              marginLeft: 6,
                              padding: 8,
                              backgroundColor: '#deefe9',
                              borderRadius: 9,
                            ),
                          ),
                        ],
                      ),
                  ],
                ),
                TextArea(
                  row: 1,
                  value: draft,
                  onChange: (v) => draft = v,
                  focused: focused,
                  onFocus: () => focused = true,
                  onBlur: () => focused = false,
                  minLines: 1,
                  maxLines: 4,
                  placeholder: 'Message',
                ),
                Column(
                  row: 2,
                  children: [
                    if (error.isNotEmpty) Text(error),
                    Row(
                      children: [
                        Button('Compose', onClick: () => focused = true),
                        Button(
                          'Send',
                          disabled: draft.trim().isEmpty,
                          onClick: send,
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

import 'package:mavis_compiler/mavis_compiler.dart';

class Address {
  String city;
  List<String> notes;
  Address({required this.city, required this.notes});
}

class Form {
  String name;
  bool newsletter;
  Form({required this.name, required this.newsletter});
}

class Profile extends Component {
  Form form = Form(name: '', newsletter: false);

  Address address = Address(city: '', notes: []);
  String greeting = '';
  int edits = 0;
  bool saved = false;

  void save() {
    saved = true;
  }

  void clear() {
    form = Form(name: '', newsletter: false);
    address.city = '';
  }

  @override
  void observe() {
    watchPair(() => form.name, () => address.city, (name, city) {
      saved = false;
      edits++;
      address.notes.add('$name in $city');
    });
    watchEffect(
      () =>
          greeting = (form.newsletter ? '${form.name}, subscribed' : form.name),
    );
  }

  @override
  View build() => Stack(
    children: [
      Input(
        placeholder: 'Name',
        value: form.name,
        onChange: (value) => form.name = value,
      ),
      Input(
        placeholder: 'City',
        value: address.city,
        onChange: (value) => address.city = value,
      ),
      Toggle(
        checked: form.newsletter,
        onChange: (value) => form.newsletter = value,
      ),
      Text(greeting),
      Text('$edits edits, ${address.notes.length} notes'),
      if (saved) Text('Saved'),
      Button('Save', onClick: save),
      Button('Clear', onClick: clear),
    ],
  );
}

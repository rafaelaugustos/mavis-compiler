import 'package:mavis_compiler/mavis_compiler.dart';

class ExpenseEditor extends Component {
  final double originalAmount;
  final void Function(double) onSave;
  final void Function() onCancel;
  ExpenseEditor({
    required this.originalAmount,
    required this.onSave,
    required this.onCancel,
  });

  String draft = '';

  @override
  void observe() {
    watch(
      () => originalAmount,
      (value, _) => draft = fixed(value, 2),
      immediate: true,
    );
  }

  void save() {
    final value = parseNumber(draft);
    if (value > 0) onSave(value);
  }

  @override
  View build() => Screen(
    children: [
      Toolbar(
        title: 'Edit amount',
        children: [
          Action(text: 'Cancel', placement: 'start', onClick: onCancel),
          Action(text: 'Save', placement: 'end', onClick: save),
        ],
      ),
      Input(
        value: draft,
        onChange: (value) => draft = value,
        placeholder: 'Amount',
        style: Style(padding: 24),
      ),
    ],
  );
}

import 'package:mavis_compiler/mavis_compiler.dart';

@Stylesheet('plan_row.css')
class PlanRow extends Component {
  final String label;
  final String value;

  PlanRow({
    super.key,
    super.col,
    super.row,
    required this.label,
    required this.value,
  });

  @override
  View build() => Grid(
    columns: '1fr auto',
    className: 'row',
    children: [
      Text(label, col: 0),
      Text(value, col: 1, className: 'value'),
    ],
  );
}

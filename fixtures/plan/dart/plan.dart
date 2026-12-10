import 'package:mavis_compiler/mavis_compiler.dart';
import 'plan_row.dart';

@Stylesheet('plan.css')
class Plan extends Component {
  int seats = 3;
  bool isYearly = false;
  bool isConfirmed = false;
  int get price => (isYearly ? 96 : 10);
  int get total => seats * price;

  void remove() {
    if (seats > 1) {
      seats--;
    }
  }

  @override
  View build() => Stack(
    className: 'screen',
    children: [
      Text('Team plan', className: 'title'),
      Text(
        'Everything in Free, and shared projects for the whole team, with no limit on how many.',
        className: 'lead',
        style: Style(textWrap: true),
      ),
      Stack(
        className: 'card',
        children: [
          PlanRow(label: 'Seats', value: '$seats'),
          PlanRow(
            label: 'Each',
            value: '${numberText(price)} a ${isYearly ? 'year' : 'month'}',
          ),
          Grid(
            columns: '1fr auto',
            className: 'setting',
            children: [
              Text('Pay by the year', col: 0),
              Toggle(
                col: 1,
                checked: isYearly,
                onChange: (value) => isYearly = value,
              ),
            ],
          ),
        ],
      ),
      Stack(
        axis: 'horizontal',
        className: 'stepper',
        style: Style(horizontalAlignment: 'center'),
        children: [
          Button('-', className: 'round', onClick: remove),
          Text('$seats', className: 'count'),
          Button('+', className: 'round', onClick: () => seats++),
        ],
      ),
      Text('${numberText(total)} in all', className: 'total'),
      Button(
        'Continue',
        className: 'primary',
        onClick: () => isConfirmed = true,
      ),
      if (isConfirmed)
        Text(
          'Thank you',
          className: 'thanks',
          style: Style(horizontalAlignment: 'right'),
        ),
    ],
  );
}

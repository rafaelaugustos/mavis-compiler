import 'package:mavis_compiler/mavis_compiler.dart';

class Stepper extends Component {
  int quantity = 1;
  int limit = 5;
  bool isLocked = false;
  int get remaining => limit - quantity;
  bool get isFull => remaining == 0;
  bool get canRemove => (quantity > 1) && !isLocked;

  void add() {
    if (!isLocked && !isFull) {
      quantity++;
    }
  }

  void remove() {
    if (canRemove) {
      quantity--;
    }
  }

  void toggle() {
    isLocked = !isLocked;
  }

  @override
  View build() => Stack(
    children: [
      Text('Quantity: $quantity'),
      if (isLocked)
        Text('Locked')
      else if (isFull)
        Text('No more room')
      else if (remaining == 1)
        Text('One left')
      else
        Text('${numberText(remaining)} left'),
      Stack(
        axis: 'horizontal',
        children: [
          Button('-', onClick: remove),
          Button('+', onClick: add),
        ],
      ),
      Button((isLocked ? 'Unlock' : 'Lock'), onClick: toggle),
      if ((quantity >= (limit / 2)) && !isFull) ...[
        Text('Past the middle'),
        Text('Limit: $limit'),
      ],
    ],
  );
}

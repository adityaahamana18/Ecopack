import LocalModel from './localModel.js';

class Order extends LocalModel {
  static table = 'orders';

  static applyDefaults(document) {
    if (document.status === undefined) document.status = 'Pending';
    if (document.notes === undefined) document.notes = '';
  }
}

export default Order;

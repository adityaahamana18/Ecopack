import LocalModel from './localModel.js';

export const BUSINESS_TYPES = [
  'College canteen',
  'Cafe',
  'Restaurant',
  'Bakery',
  'Food startup',
  'Cloud kitchen',
  'Other',
];

class User extends LocalModel {
  static table = 'users';

  static hiddenFields = ['passwordHash'];

  static applyDefaults(document) {
    if (!document.phone) document.phone = '';
    if (!document.role) document.role = 'customer';
  }
}

export default User;

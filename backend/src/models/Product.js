import LocalModel from './localModel.js';

export const PRODUCT_CATEGORIES = [
  'Food Boxes',
  'Cups & Containers',
  'Bowls',
  'Paper Bags',
  'Wrapping Paper',
  'Trays',
];

class Product extends LocalModel {
  static table = 'products';

  static applyDefaults(document) {
    if (document.features === undefined) document.features = [];
    if (document.image === undefined) document.image = '';
    if (document.isActive === undefined) document.isActive = true;
    if (document.isDemoData === undefined) document.isDemoData = true;
  }
}

export default Product;

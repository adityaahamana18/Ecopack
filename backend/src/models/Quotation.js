import LocalModel from './localModel.js';

class Quotation extends LocalModel {
  static table = 'quotations';

  static hiddenFields = ['branding.logoDataUrl'];

  static applyDefaults(document) {
    if (document.status === undefined) document.status = 'Pending';
  }
}

export default Quotation;

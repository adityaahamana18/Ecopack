import {
  createCustomerQuotation,
  getCustomerQuotation,
  listCustomerQuotations,
} from '../services/quotation.service.js';

export async function createQuotation(request, response) {
  const quotation = await createCustomerQuotation(request.user._id, request.body);
  response.status(201).json({
    success: true,
    data: quotation,
    message: 'Quotation request submitted. No price or supplier commitment has been made.',
  });
}

export async function listQuotations(request, response) {
  const result = await listCustomerQuotations(request.user._id, request.query);
  response.json({ success: true, ...result });
}

export async function getQuotation(request, response) {
  const quotation = await getCustomerQuotation(
    request.user._id,
    request.params.quotationNumber,
  );
  response.json({ success: true, data: quotation });
}

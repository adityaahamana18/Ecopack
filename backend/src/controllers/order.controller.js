import {
  createCustomerOrder,
  getCustomerOrder,
  listCustomerOrders,
} from '../services/order.service.js';

export async function createOrder(request, response) {
  const order = await createCustomerOrder(request.user._id, request.body);
  response.status(201).json({
    success: true,
    data: order,
    message: 'Order request submitted. Supplier confirmation is pending; no payment was processed.',
  });
}

export async function listOrders(request, response) {
  const result = await listCustomerOrders(request.user._id, request.query);
  response.json({ success: true, ...result });
}

export async function getOrder(request, response) {
  const order = await getCustomerOrder(request.user._id, request.params.orderNumber);
  response.json({ success: true, data: order });
}

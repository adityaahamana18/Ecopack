import {
  createAdminProduct,
  deactivateAdminProduct,
  getAdminDashboard,
  getAdminQuotation,
  listAdminCategories,
  listAdminInventory,
  listAdminOrders,
  listAdminProducts,
  listAdminQuotations,
  updateAdminInventory,
  updateAdminOrderStatus,
  updateAdminProduct,
  updateAdminQuotationStatus,
} from '../services/admin.service.js';

export async function dashboard(_request, response) {
  response.json({ success: true, data: await getAdminDashboard() });
}

export async function listProducts(request, response) {
  response.json({ success: true, ...await listAdminProducts(request.query) });
}

export async function categories(_request, response) {
  response.json({ success: true, data: await listAdminCategories() });
}

export async function createProduct(request, response) {
  response.status(201).json({
    success: true,
    data: await createAdminProduct(request.body),
  });
}

export async function updateProduct(request, response) {
  response.json({
    success: true,
    data: await updateAdminProduct(request.params.id, request.body),
  });
}

export async function deactivateProduct(request, response) {
  response.json({
    success: true,
    data: await deactivateAdminProduct(request.params.id),
    message: 'Product deactivated; existing order records are preserved.',
  });
}

export async function listOrders(request, response) {
  response.json({ success: true, ...await listAdminOrders(request.query) });
}

export async function updateOrderStatus(request, response) {
  response.json({
    success: true,
    data: await updateAdminOrderStatus(request.params.orderNumber, request.body?.status),
  });
}

export async function listQuotations(request, response) {
  response.json({ success: true, ...await listAdminQuotations(request.query) });
}

export async function getQuotation(request, response) {
  response.json({
    success: true,
    data: await getAdminQuotation(request.params.quotationNumber),
  });
}

export async function updateQuotationStatus(request, response) {
  response.json({
    success: true,
    data: await updateAdminQuotationStatus(
      request.params.quotationNumber,
      request.body?.status,
    ),
  });
}

export async function inventory(request, response) {
  response.json({ success: true, ...await listAdminInventory(request.query) });
}

export async function updateInventory(request, response) {
  response.json({
    success: true,
    data: await updateAdminInventory(request.params.id, request.body),
  });
}

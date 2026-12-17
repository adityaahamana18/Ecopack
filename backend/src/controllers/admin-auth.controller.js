export function getAdminAccess(_request, response) {
  response.json({ success: true, message: 'Admin access granted.' });
}

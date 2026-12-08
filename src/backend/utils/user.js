const TABLES = {
  customer: { table: "customers", idCol: "customer_id" },
  seller: { table: "sellers", idCol: "seller_id" },
};

// never send password_hash to the client
const publicUser = (row, role) => ({
  id: row[TABLES[role].idCol],
  role,
  name: row.name,
  email: row.email,
  phone: row.phone,
  profile_image: row.profile_image || null,
  ...(role === "seller" && { store_name: row.store_name }),
});

module.exports = { TABLES, publicUser };
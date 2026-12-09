// Data layer for MyGarage — products, customers, vendors, promotions, and ad applications are stored in Supabase; orders remain in-memory until migrated.
import * as productsRepo from "@/lib/supabase/products-repo";
import * as customersRepo from "@/lib/supabase/customers-repo";
import * as vendorsRepo from "@/lib/supabase/vendors-repo";
import * as promotionsRepo from "@/lib/supabase/promotions-repo";
import * as adApplicationsRepo from "@/lib/supabase/ad-applications-repo";
import * as buyerAddressesRepo from "@/lib/supabase/buyer-addresses-repo";
import * as buyerWishlistRepo from "@/lib/supabase/buyer-wishlist-repo";
import * as buyerSupportTicketsRepo from "@/lib/supabase/buyer-support-tickets-repo";
import * as buyerServicesRepo from "@/lib/supabase/buyer-services-repo";
import * as buyerVehiclesRepo from "@/lib/supabase/buyer-vehicles-repo";
import * as vehicleServiceHistoryRepo from "@/lib/supabase/vehicle-service-history-repo";
import * as recommendationsRepo from "@/lib/supabase/recommendations-repo";
import * as buyerControlCenterRepo from "@/lib/supabase/buyer-control-center-repo";
import * as productOrdersRepo from "@/lib/supabase/product-orders-repo";

/** One value within a variant axis (e.g. “4L”). */
export type ProductVariantOptionValue = {
  id: string;
  label: string;
};

/** A variant dimension: name + list of mutually exclusive values (e.g. “Volume” → 1L, 4L). */
export type ProductVariantOption = {
  id: string;
  name: string;
  values: ProductVariantOptionValue[];
};

/**
 * One sellable SKU. Use either:
 * - `variantOptions` empty: `label` is free text (single dropdown of finished choices).
 * - `variantOptions` non-empty: `selections` maps each option id → value id; `label` is a display summary.
 */
export type ProductVariant = {
  id: string;
  label: string;
  selections: Record<string, string>;
  price: number;
};

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  image: string;
  images: string[];
  featured: boolean;
  featuredRequestPending: boolean;
  published: boolean;
  category: string;
  subcategory: string;
  brand: string;
  sku: string;
  slug: string;
  tags: string[];
  weightKg: number | null;
  /** Named axes (size, volume, …). Empty = variants are flat `label`-only rows. */
  variantOptions: ProductVariantOption[];
  /** When non-empty, buyers pick one variant; prices are per variant. */
  variants: ProductVariant[];
  vendorId: string;
  createdAt: Date;
  updatedAt: Date;
}

/** Payload for creating a product; extended catalog fields are optional and get DB defaults. */
export type ProductInsert = Required<Pick<Product, "name" | "description" | "price" | "vendorId">> &
  Partial<
    Omit<Product, "id" | "createdAt" | "updatedAt" | "name" | "description" | "price" | "vendorId">
  > & { id?: string };

export type OrderStatus =
  | 'pending'
  | 'pending_fulfillment'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export interface Order {
  id: string;
  customerId: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: OrderStatus;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  createdAt: Date;
  updatedAt: Date;
  checkoutId?: string | null;
  trackingNumber?: string | null;
  carrier?: string | null;
  paidAt?: Date | null;
  processingAt?: Date | null;
  shippedAt?: Date | null;
  deliveredAt?: Date | null;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  vendorId: string;
}

export interface Inventory {
  id: string;
  productId: string;
  quantity: number;
  lastRestocked: Date;
  warehouseLocation: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  totalOrders: number;
  totalSpent: number;
  createdAt: Date;
}

export type CustomerInsert = Omit<Customer, "id" | "createdAt"> & { id?: string };

export type BuyerProfile = {
  customer: Customer;
  stats: {
    wishlistItems: number;
    addresses: number;
    supportTickets: number;
    serviceRequests: number;
    vehicles: number;
  };
  defaultAddress: BuyerAddress | null;
};

export interface Promotion {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxUses: number;
  currentUses: number;
  validFrom: Date;
  validUntil: Date;
  active: boolean;
}

export interface PromoCarouselItem {
  id: string;
  productId: string;
  bannerUrl: string;
  sortOrder: number;
  source: "admin" | "vendor_application";
  adApplicationId?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdApplication {
  id: string;
  vendorId: string;
  scope: 'single' | 'all';
  productId?: string;
  productName?: string;
  message?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

export interface Vendor {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  rating: number;
  totalProducts: number;
  /** Public URL for the provider/vendor profile photo. */
  imageUrl?: string | null;
  /** True when the admin approved access to the vendor dashboard. */
  vendorVerified: boolean;
  /** True when the admin approved access to the service-provider dashboard. */
  servicesVerified: boolean;
  /** Keywords this provider serves; empty = generalist (eligible for all dispatch categories). */
  serviceOfferings: string[];
  createdAt: Date;
}

export type VendorInsert = Omit<Vendor, "id" | "createdAt" | "vendorVerified" | "servicesVerified"> & {
  id?: string;
  vendorVerified?: boolean;
  servicesVerified?: boolean;
};

export type PayoutFrequency = "instant" | "daily" | "weekly" | "biweekly" | "monthly";

export interface VendorPayoutPreference {
  vendorId: string;
  payoutMethod: "mobile_money" | "bank_account";
  payoutAccountName: string;
  payoutAccountNumber: string;
  network: string;
  currency: "UGX";
  frequency: PayoutFrequency;
  minimumPayoutAmount: number;
  autoDisburseEnabled: boolean;
  nextPayoutDate: Date | null;
  updatedAt: Date;
}

export interface PaymentRecord {
  id: string;
  checkoutType: "product" | "service";
  customerId: string;
  customerName: string;
  vendorId: string;
  vendorName: string;
  amount: number;
  currency: "UGX";
  provider: "paytota";
  providerReference: string;
  status: "pending" | "processing" | "succeeded" | "failed" | "cancelled";
  createdAt: Date;
  paidAt?: Date;
}

export interface DisbursementRecord {
  id: string;
  vendorId: string;
  vendorName: string;
  sourceType: "product_checkout" | "service_payment";
  sourceReference: string;
  grossAmount: number;
  feeAmount: number;
  netAmount: number;
  currency: "UGX";
  status: "pending_approval" | "approved" | "processing" | "paid" | "failed" | "rejected" | "reversed";
  payoutReference?: string;
  scheduledFor?: Date;
  paidOutAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type BuyerAddress = buyerAddressesRepo.BuyerAddress;
export type BuyerWishlistItem = buyerWishlistRepo.BuyerWishlistItem;
export type BuyerSupportTicket = buyerSupportTicketsRepo.BuyerSupportTicket;
export type BuyerServiceRequest = buyerServicesRepo.BuyerServiceRequest;
export type BuyerProviderRating = buyerServicesRepo.BuyerProviderRating;
export type BuyerVehicle = buyerVehiclesRepo.BuyerVehicle;
export type VehicleServiceHistoryEntry = vehicleServiceHistoryRepo.VehicleServiceHistoryEntry;
export type RecommendedProduct = recommendationsRepo.RecommendedProduct;

const DEFAULT_TAX_RATE = 0.08;

const mockOrders: Order[] = [
  {
    id: '1',
    customerId: '1',
    items: [
      { id: '1', productId: '1', productName: 'Premium Oil Filter', quantity: 2, price: 12.99, vendorId: '1' },
      { id: '2', productId: '2', productName: 'Brake Pads Set', quantity: 1, price: 45.99, vendorId: '2' },
    ],
    subtotal: 71.97,
    tax: 5.76,
    total: 77.73,
    status: 'delivered',
    customerName: 'John Smith',
    customerEmail: 'john@example.com',
    shippingAddress: '123 Main St, Anytown',
    createdAt: new Date('2024-02-20'),
    updatedAt: new Date('2024-02-25'),
  },
  {
    id: '2',
    customerId: '2',
    items: [
      { id: '1', productId: '6', productName: 'Car Battery 12V 100Ah', quantity: 1, price: 129.99, vendorId: '2' },
    ],
    subtotal: 129.99,
    tax: 10.40,
    total: 140.39,
    status: 'shipped',
    customerName: 'Sarah Johnson',
    customerEmail: 'sarah@example.com',
    shippingAddress: '456 Oak Ave, Somewhere',
    createdAt: new Date('2024-03-15'),
    updatedAt: new Date('2024-03-18'),
  },
];

// In-memory storage for non-migrated entities
let orders = [...mockOrders];

let paymentRecords: PaymentRecord[] = [
  {
    id: "pay-1001",
    checkoutType: "product",
    customerId: "1",
    customerName: "John Smith",
    vendorId: "1",
    vendorName: "FilterPro Inc",
    amount: 25.98,
    currency: "UGX",
    provider: "paytota",
    providerReference: "PT-REF-1001",
    status: "succeeded",
    createdAt: new Date("2026-03-20T08:10:00Z"),
    paidAt: new Date("2026-03-20T08:12:00Z"),
  },
  {
    id: "pay-1002",
    checkoutType: "product",
    customerId: "2",
    customerName: "Sarah Johnson",
    vendorId: "2",
    vendorName: "BrakeMaster Corp",
    amount: 129.99,
    currency: "UGX",
    provider: "paytota",
    providerReference: "PT-REF-1002",
    status: "processing",
    createdAt: new Date("2026-03-22T10:30:00Z"),
  },
  {
    id: "pay-2001",
    checkoutType: "service",
    customerId: "3",
    customerName: "Mike Wilson",
    vendorId: "2",
    vendorName: "BrakeMaster Corp",
    amount: 85000,
    currency: "UGX",
    provider: "paytota",
    providerReference: "PT-SVC-2001",
    status: "succeeded",
    createdAt: new Date("2026-03-23T07:40:00Z"),
    paidAt: new Date("2026-03-23T07:45:00Z"),
  },
];

let disbursementRecords: DisbursementRecord[] = [
  {
    id: "disb-3001",
    vendorId: "1",
    vendorName: "FilterPro Inc",
    sourceType: "product_checkout",
    sourceReference: "ord-1",
    grossAmount: 25.98,
    feeAmount: 1.30,
    netAmount: 24.68,
    currency: "UGX",
    status: "pending_approval",
    createdAt: new Date("2026-03-20T09:00:00Z"),
    updatedAt: new Date("2026-03-20T09:00:00Z"),
  },
  {
    id: "disb-3002",
    vendorId: "2",
    vendorName: "BrakeMaster Corp",
    sourceType: "service_payment",
    sourceReference: "srv-44",
    grossAmount: 85000,
    feeAmount: 4250,
    netAmount: 80750,
    currency: "UGX",
    status: "processing",
    payoutReference: "PT-DISB-3002",
    scheduledFor: new Date("2026-03-25T09:00:00Z"),
    createdAt: new Date("2026-03-23T10:00:00Z"),
    updatedAt: new Date("2026-03-24T08:00:00Z"),
  },
];

let payoutPreferences: VendorPayoutPreference[] = [
  {
    vendorId: "1",
    payoutMethod: "mobile_money",
    payoutAccountName: "FilterPro Finance",
    payoutAccountNumber: "256772000111",
    network: "MTN",
    currency: "UGX",
    frequency: "weekly",
    minimumPayoutAmount: 50000,
    autoDisburseEnabled: true,
    nextPayoutDate: new Date("2026-03-28T08:00:00Z"),
    updatedAt: new Date("2026-03-24T08:30:00Z"),
  },
  {
    vendorId: "2",
    payoutMethod: "bank_account",
    payoutAccountName: "BrakeMaster Ops",
    payoutAccountNumber: "010120003453",
    network: "Stanbic",
    currency: "UGX",
    frequency: "daily",
    minimumPayoutAmount: 25000,
    autoDisburseEnabled: false,
    nextPayoutDate: new Date("2026-03-25T08:00:00Z"),
    updatedAt: new Date("2026-03-24T09:00:00Z"),
  },
];

// Product operations (Supabase)
export const getProducts = async () => productsRepo.listProducts();
export const getProductsByCategories = async (categories: string[]) =>
  productsRepo.listProductsByCategories(categories);
export const getHomeFeed = async (
  customerId?: string,
  limit = 80,
  options?: { forceRefresh?: boolean },
) => recommendationsRepo.listRecommendedHomeFeed(customerId, limit, options);
export const refreshHomeFeedsForAllCustomers = async (limit = 120) =>
  recommendationsRepo.refreshAllCustomerHomeFeeds(limit);

export const getProduct = async (id: string) => {
  const product = await productsRepo.getProductById(id);
  return product;
};
export const getProductsByIds = async (ids: string[]) => productsRepo.getProductsByIds(ids);

export const createProduct = async (product: ProductInsert) => {
  return productsRepo.insertProduct({
    ...product,
    featured: product.featured ?? false,
    featuredRequestPending: product.featuredRequestPending ?? false,
  });
};

export const updateProduct = async (id: string, updates: Partial<Product>) => {
  const existing = await productsRepo.getProductById(id);
  if (!existing) return null;

  const nextUpdates: Partial<Product> = { ...updates };
  if (typeof updates.featured === 'boolean') {
    nextUpdates.featuredRequestPending = updates.featured
      ? false
      : existing.featuredRequestPending;
  }

  return productsRepo.updateProductById(id, nextUpdates);
};

export const deleteProduct = async (id: string) => productsRepo.deleteProductById(id);

// Order operations (Supabase product_orders)
export const getOrders = async () => productOrdersRepo.listAllProductOrders();
export const getOrder = async (id: string) => productOrdersRepo.getProductOrderById(id);
export const createOrder = async (order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>) => {
  const newOrder: Order = {
    ...order,
    id: Date.now().toString(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  orders.push(newOrder);
  return newOrder;
};

export const updateOrder = async (id: string, updates: Partial<Order>) => {
  if (updates.status) {
    const { parseProductOrderStatus } = await import("@/lib/product-order-status");
    const next = parseProductOrderStatus(updates.status);
    if (!next) return null;
    return productOrdersRepo.updateProductOrderStatus(id, {
      status: next,
      trackingNumber: updates.trackingNumber,
      carrier: updates.carrier,
    });
  }
  return productOrdersRepo.getProductOrderById(id);
};

// Customer operations
export const getCustomers = async () => customersRepo.listCustomers();
export const getCustomer = async (id: string) => customersRepo.getCustomerById(id);
export const createCustomer = async (customer: CustomerInsert) => customersRepo.insertCustomer(customer);
export const updateCustomer = async (id: string, updates: Partial<Customer>) => {
  return customersRepo.updateCustomerById(id, updates);
};
export const deleteCustomer = async (id: string) => customersRepo.deleteCustomerById(id);

export const getCustomerByEmail = async (email: string) => {
  const direct = await customersRepo.getCustomerByEmailExact(email);
  if (direct) return direct;
  const all = await customersRepo.listCustomers();
  const lookup = email.trim().toLowerCase();
  return all.find((c) => c.email.toLowerCase() === lookup);
};

export const getCustomerByPhone = async (phone: string) => customersRepo.getCustomerByPhone(phone);

export const getBuyerProfile = async (customerId: string): Promise<BuyerProfile | null> => {
  const customer = await customersRepo.getCustomerById(customerId);
  if (!customer) return null;

  const [addresses, wishlist, tickets, serviceRequests, vehicles] = await Promise.all([
    buyerAddressesRepo.listBuyerAddresses(customerId),
    buyerWishlistRepo.listBuyerWishlistItems(customerId),
    buyerSupportTicketsRepo.listBuyerSupportTickets(customerId),
    buyerServicesRepo.listBuyerServiceRequests(customerId),
    buyerVehiclesRepo.listBuyerVehicles(customerId),
  ]);

  const defaultAddress =
    addresses.find((a) => a.isDefault) ?? (addresses.length > 0 ? addresses[0] : null);

  return {
    customer,
    stats: {
      wishlistItems: wishlist.length,
      addresses: addresses.length,
      supportTickets: tickets.length,
      serviceRequests: serviceRequests.length,
      vehicles: vehicles.length,
    },
    defaultAddress,
  };
};

// Promotion operations
export const getPromotions = async () => promotionsRepo.listPromotions();
export const getPromotion = async (id: string) => promotionsRepo.getPromotionById(id);
export const createPromotion = async (promotion: Omit<Promotion, 'id'>) => {
  return promotionsRepo.insertPromotion(promotion);
};
export const updatePromotion = async (id: string, updates: Partial<Promotion>) => {
  return promotionsRepo.updatePromotionById(id, updates);
};
export const deletePromotion = async (id: string) => promotionsRepo.deletePromotionById(id);

// Promo carousel operations
export const getPromoCarouselItems = async () => promotionsRepo.listPromoCarouselItems();
export const createPromoCarouselItem = async (
  payload: Omit<PromoCarouselItem, "id" | "createdAt" | "updatedAt"> & { id?: string },
) => promotionsRepo.insertPromoCarouselItem(payload);
export const updatePromoCarouselItem = async (id: string, updates: Partial<PromoCarouselItem>) =>
  promotionsRepo.updatePromoCarouselItemById(id, updates);
export const deletePromoCarouselItem = async (id: string) => promotionsRepo.deletePromoCarouselItemById(id);

// Ad application operations
export const getAdApplications = async () => adApplicationsRepo.listAdApplications();
export const getAdApplication = async (id: string) => adApplicationsRepo.getAdApplicationById(id);
export const createAdApplication = async (
  application: Omit<AdApplication, 'id' | 'createdAt' | 'updatedAt' | 'status'>
) => {
  return adApplicationsRepo.insertAdApplication(application);
};

export const updateAdApplication = async (id: string, updates: Partial<AdApplication>) => {
  return adApplicationsRepo.updateAdApplicationById(id, updates);
};

// Buyer addresses
export const getBuyerAddresses = async (customerId: string) => buyerAddressesRepo.listBuyerAddresses(customerId);
export const createBuyerAddress = async (payload: buyerAddressesRepo.BuyerAddressInsert) => {
  return buyerAddressesRepo.insertBuyerAddress(payload);
};
export const updateBuyerAddress = async (id: string, updates: Partial<BuyerAddress>) => {
  return buyerAddressesRepo.updateBuyerAddressById(id, updates);
};
export const deleteBuyerAddress = async (id: string) => buyerAddressesRepo.deleteBuyerAddressById(id);

// Buyer vehicles (My Garage)
export const getBuyerVehicles = async (customerId: string) => buyerVehiclesRepo.listBuyerVehicles(customerId);
export const getBuyerVehicle = async (id: string) => buyerVehiclesRepo.getBuyerVehicleById(id);
export const createBuyerVehicle = async (payload: buyerVehiclesRepo.BuyerVehicleInsert) =>
  buyerVehiclesRepo.insertBuyerVehicle(payload);
export const updateBuyerVehicle = async (id: string, updates: Partial<BuyerVehicle>) =>
  buyerVehiclesRepo.updateBuyerVehicleById(id, updates);
export const bumpBuyerVehicleMileageIfHigher = async (id: string, odometerKm: number) =>
  buyerVehiclesRepo.bumpBuyerVehicleMileageIfHigher(id, odometerKm);
export const deleteBuyerVehicle = async (id: string) => buyerVehiclesRepo.deleteBuyerVehicleById(id);
export const updateBuyerVehicleStatusByProvider = async (
  id: string,
  update: buyerVehiclesRepo.BuyerVehicleProviderUpdate,
) => buyerVehiclesRepo.updateBuyerVehicleStatusByProvider(id, update);

// Vehicle service history
export const attachVehicleToServiceRequest = async (id: string, vehicleId: string) =>
  buyerServicesRepo.attachVehicleToServiceRequest(id, vehicleId);

export const getVehicleServiceHistory = async (
  vehicleId: string,
  filters?: vehicleServiceHistoryRepo.VehicleServiceHistoryFilters,
) => vehicleServiceHistoryRepo.listVehicleServiceHistory(vehicleId, filters);
export const createVehicleServiceHistoryEntry = async (
  payload: vehicleServiceHistoryRepo.VehicleServiceHistoryInsert,
) => vehicleServiceHistoryRepo.insertVehicleServiceHistory(payload);

// Buyer wishlist
export const getBuyerWishlistItems = async (customerId: string) => buyerWishlistRepo.listBuyerWishlistItems(customerId);
export const createBuyerWishlistItem = async (payload: buyerWishlistRepo.BuyerWishlistInsert) => {
  return buyerWishlistRepo.insertBuyerWishlistItem(payload);
};
export const deleteBuyerWishlistItem = async (id: string) => buyerWishlistRepo.deleteBuyerWishlistItemById(id);
export const getBuyerWishlistItemForProduct = async (customerId: string, productId: string) =>
  buyerWishlistRepo.getBuyerWishlistItemByCustomerAndProductId(customerId, productId);
export const deleteBuyerWishlistItemForProduct = async (customerId: string, productId: string) =>
  buyerWishlistRepo.deleteBuyerWishlistItemByCustomerAndProductId(customerId, productId);

// Buyer support tickets
export const getBuyerSupportTickets = async (customerId: string) => buyerSupportTicketsRepo.listBuyerSupportTickets(customerId);
export const createBuyerSupportTicket = async (payload: buyerSupportTicketsRepo.BuyerSupportTicketInsert) => {
  return buyerSupportTicketsRepo.insertBuyerSupportTicket(payload);
};
export const getBuyerSupportTicket = async (id: string) => buyerSupportTicketsRepo.getBuyerSupportTicketById(id);
export const updateBuyerSupportTicket = async (id: string, updates: Partial<BuyerSupportTicket>) =>
  buyerSupportTicketsRepo.updateBuyerSupportTicketById(id, updates);
export const deleteBuyerSupportTicket = async (id: string) => buyerSupportTicketsRepo.deleteBuyerSupportTicketById(id);

// Buyer services
export const getBuyerServiceRequests = async (customerId: string) => buyerServicesRepo.listBuyerServiceRequests(customerId);
export const getBuyerServiceRequestForCustomer = async (id: string, customerId: string) =>
  buyerServicesRepo.getBuyerServiceRequestByIdForCustomer(id, customerId);
export const countProviderCompletedServiceJobs = async (providerId: string) =>
  buyerServicesRepo.countCompletedJobsForProvider(providerId);
export const getAllBuyerServiceRequests = async () => buyerServicesRepo.listAllBuyerServiceRequests();
export const getVendorScopedBuyerServiceRequests = async (vendorId: string, limit?: number) =>
  buyerServicesRepo.listVendorScopedBuyerServiceRequests(vendorId, limit);
export const createBuyerServiceRequest = async (payload: buyerServicesRepo.BuyerServiceRequestInsert) => {
  return buyerServicesRepo.insertBuyerServiceRequest(payload);
};
export const findOpenBuyerServiceRequest = async (customerId: string, exceptId?: string) =>
  buyerServicesRepo.findOpenBuyerServiceRequest(customerId, exceptId);
export const updateBuyerServiceRequestStatus = async (id: string, status: buyerServicesRepo.BuyerServiceRequest["status"]) => {
  return buyerServicesRepo.updateBuyerServiceRequestStatusById(id, status);
};
export const getBuyerServiceRequestById = async (id: string) => buyerServicesRepo.getBuyerServiceRequestById(id);
export const updateBuyerServiceRequestProviderLocation = async (id: string, lat: number, lng: number) =>
  buyerServicesRepo.updateBuyerServiceRequestProviderLocation(id, lat, lng);
export const updateBuyerServiceRequestDestinationCoords = async (id: string, lat: number, lng: number) =>
  buyerServicesRepo.updateBuyerServiceRequestDestinationCoords(id, lat, lng);
export const vendorAcceptServiceRequest = async (id: string, providerId: string) =>
  buyerServicesRepo.vendorAcceptServiceRequest(id, providerId);
export const assignProviderToUnassignedServiceRequest = async (id: string, providerId: string) =>
  buyerServicesRepo.assignProviderToUnassignedServiceRequest(id, providerId);
export const getBuyerProviderRatings = async (customerId: string) => buyerServicesRepo.listBuyerProviderRatings(customerId);
export const upsertBuyerProviderRating = async (payload: buyerServicesRepo.BuyerProviderRatingUpsert) => {
  return buyerServicesRepo.upsertBuyerProviderRating(payload);
};

// Buyer control center (profile hub)
export const getBuyerControlCenter = async (customerId: string) =>
  buyerControlCenterRepo.getBuyerControlCenter(customerId);
export const getBuyerAccountDetails = async (customerId: string) =>
  buyerControlCenterRepo.getBuyerAccountDetails(customerId);
export const updateBuyerAccountDetails = async (
  customerId: string,
  patch: Parameters<typeof buyerControlCenterRepo.updateBuyerAccountDetails>[1],
) => buyerControlCenterRepo.updateBuyerAccountDetails(customerId, patch);
export const getBuyerNotificationPreferences = async (customerId: string) =>
  buyerControlCenterRepo.getNotificationPreferences(customerId);
export const updateBuyerNotificationPreferences = async (
  customerId: string,
  patch: Parameters<typeof buyerControlCenterRepo.upsertNotificationPreferences>[1],
) => buyerControlCenterRepo.upsertNotificationPreferences(customerId, patch);
export const listBuyerNotifications = async (customerId: string) =>
  buyerControlCenterRepo.listBuyerNotifications(customerId);
export const markBuyerNotificationRead = async (notificationId: string, customerId: string) =>
  buyerControlCenterRepo.markNotificationRead(notificationId, customerId);
export const markAllBuyerNotificationsRead = async (customerId: string) =>
  buyerControlCenterRepo.markAllNotificationsRead(customerId);
export const getBuyerAppPreferences = async (customerId: string) =>
  buyerControlCenterRepo.getAppPreferences(customerId);
export const updateBuyerAppPreferences = async (
  customerId: string,
  patch: Parameters<typeof buyerControlCenterRepo.upsertAppPreferences>[1],
) => buyerControlCenterRepo.upsertAppPreferences(customerId, patch);
export const listBuyerVehicleDocuments = async (customerId: string) =>
  buyerControlCenterRepo.listBuyerVehicleDocuments(customerId);
export const createBuyerVehicleDocument = async (payload: buyerControlCenterRepo.BuyerVehicleDocumentInsert) =>
  buyerControlCenterRepo.insertBuyerVehicleDocument(payload);
export const deleteBuyerVehicleDocument = async (id: string, customerId: string) =>
  buyerControlCenterRepo.deleteBuyerVehicleDocument(id, customerId);
export const listBuyerServiceRecommendations = async (customerId: string) =>
  buyerControlCenterRepo.listServiceRecommendations(customerId);
export const listBuyerServiceRecommendationsForVehicle = async (vehicleId: string) =>
  buyerControlCenterRepo.listServiceRecommendationsForVehicle(vehicleId);
export const upsertBuyerJobFollowUpRecommendation = async (
  payload: Parameters<typeof buyerControlCenterRepo.upsertJobFollowUpRecommendation>[0],
) => buyerControlCenterRepo.upsertJobFollowUpRecommendation(payload);
export const updateBuyerServiceRecommendationStatus = async (
  id: string,
  customerId: string,
  status: Parameters<typeof buyerControlCenterRepo.updateRecommendationStatus>[2],
) => buyerControlCenterRepo.updateRecommendationStatus(id, customerId, status);
export const listBuyerPayments = async (customerId: string) =>
  buyerControlCenterRepo.listBuyerPayments(customerId);
export const getBuyerAnalytics = async (customerId: string) =>
  buyerControlCenterRepo.getBuyerAnalytics(customerId);
export const listServiceRequestMessages = async (requestId: string, customerId: string) =>
  buyerControlCenterRepo.listServiceRequestMessages(requestId, customerId);
export const sendServiceRequestMessage = async (requestId: string, customerId: string, message: string) =>
  buyerControlCenterRepo.insertServiceRequestMessage(requestId, customerId, message);

// Buyer subscriptions
export const getActiveBuyerSubscription = async (customerId: string) =>
  buyerSubscriptionsRepo.getActiveBuyerSubscription(customerId);
export const listBuyerSubscriptionHistory = async (customerId: string) =>
  buyerSubscriptionsRepo.listBuyerSubscriptionHistory(customerId);
export const createPendingBuyerSubscription = async (
  customerId: string,
  planTier: Parameters<typeof buyerSubscriptionsRepo.createPendingSubscription>[1],
  checkoutId?: string | null,
) => buyerSubscriptionsRepo.createPendingSubscription(customerId, planTier, checkoutId);
export const activateBuyerSubscriptionByCheckout = async (checkoutId: string) =>
  buyerSubscriptionsRepo.activateSubscriptionByCheckout(checkoutId);
export const cancelBuyerSubscription = async (customerId: string) =>
  buyerSubscriptionsRepo.cancelBuyerSubscription(customerId);

// Vendor operations
export const getVendors = async () => {
  const allVendors = await vendorsRepo.listVendors();
  const allProducts = await productsRepo.listProducts();
  return allVendors.map((vendor) => ({
    ...vendor,
    totalProducts: allProducts.filter((product) => product.vendorId === vendor.id).length,
  }));
};

/** Admin vendor directory: paginated list (no full-catalog product scan). */
export type VendorsDirectoryFilter = vendorsRepo.VendorsDirectoryFilter;
export type VendorsDirectoryPageArgs = vendorsRepo.VendorsDirectoryPageArgs;
export const getVendorsAdminDirectoryPage = async (args: vendorsRepo.VendorsDirectoryPageArgs) =>
  vendorsRepo.listVendorsDirectoryPage(args);
export const getVendorsAdminDirectoryStats = async () => vendorsRepo.getVendorsDirectoryStats();

export const getVendor = async (id: string) => {
  const vendor = await vendorsRepo.getVendorById(id);
  if (!vendor) return undefined;

  const allProducts = await productsRepo.listProducts();
  return {
    ...vendor,
    totalProducts: allProducts.filter((product) => product.vendorId === vendor.id).length,
  };
};
export const createVendor = async (vendor: VendorInsert) => {
  const newVendor = await vendorsRepo.insertVendor({
    ...vendor,
    totalProducts: 0,
    serviceOfferings: vendor.serviceOfferings ?? [],
  });
  return newVendor;
};

export const updateVendor = async (id: string, updates: Partial<Vendor>) => {
  return vendorsRepo.updateVendorById(id, updates);
};

export const deleteVendor = async (id: string) => {
  // 1. Delete products + their storage images (must happen before vendor row is removed
  //    so we can still query products by vendor_id).
  await productsRepo.deleteProductsByVendorId(id);

  // 2. Delete orphaned rows in tables that have no FK to vendors — Postgres cannot
  //    cascade these automatically, so we handle them explicitly.
  await vendorsRepo.deleteVendorAdApplications(id);
  await vendorsRepo.deleteVendorProviderRatings(id);

  // 3. Delete the vendor row. Postgres FK cascades fire here and remove:
  //    vendor_payout_accounts, admin_disbursements, product_vendor_settlements,
  //    service_request_assignments, service_request_quotes, service_provider_payouts.
  //    Columns with ON DELETE SET NULL (checkout_line_items, paytota_transactions,
  //    product_order_items, refund_requests, buyer_service_requests, service_payments)
  //    are nulled automatically.
  const deleted = await vendorsRepo.deleteVendorById(id);
  if (!deleted) return false;

  // 4. Delete the Supabase Auth account last — after all DB rows are gone — so the
  //    vendor can no longer sign in.
  await vendorsRepo.deleteVendorAuthUser(id);

  // 5. Clean up in-memory order cache (mock data layer).
  orders = orders
    .map((order) => {
      const filteredItems = order.items.filter((item) => item.vendorId !== id);
      if (filteredItems.length === 0) return null;

      const subtotal = filteredItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const tax = Number((subtotal * DEFAULT_TAX_RATE).toFixed(0));
      const total = Number((subtotal + tax).toFixed(0));

      return {
        ...order,
        items: filteredItems,
        subtotal,
        tax,
        total,
        updatedAt: new Date(),
      };
    })
    .filter((order): order is Order => order !== null);

  return true;
};

// Vendor-specific queries
export const getVendorProducts = async (vendorId: string) => {
  return productsRepo.listProductsByVendor(vendorId);
};

export const getVendorOrders = async (vendorId: string) => {
  return productOrdersRepo.listProductOrdersByVendorId(vendorId);
};

export const getVendorAnalytics = async (vendorId: string) => {
  const vendorProducts = await productsRepo.listProductsByVendor(vendorId);
  const vendorOrders = await productOrdersRepo.listProductOrdersByVendorId(vendorId);

  const totalRevenue = vendorOrders.reduce((sum, order) => {
    const vendorOrderValue = order.items
      .filter(item => item.vendorId === vendorId)
      .reduce((itemSum, item) => itemSum + (item.price * item.quantity), 0);
    return sum + vendorOrderValue;
  }, 0);

  const totalOrders = vendorOrders.length;
  const totalProducts = vendorProducts.length;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const now = new Date();
  const monthlyBuckets = Array.from({ length: 6 }).map((_, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleString("en-US", { month: "short" }),
      revenue: 0,
      orders: 0,
    };
  });

  vendorOrders.forEach((order) => {
    const d = new Date(order.createdAt);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const bucket = monthlyBuckets.find((item) => item.key === key);
    if (!bucket) return;
    const orderRevenue = order.items
      .filter((item) => item.vendorId === vendorId)
      .reduce((sum, item) => sum + item.price * item.quantity, 0);
    bucket.revenue += orderRevenue;
    bucket.orders += 1;
  });

  return {
    totalRevenue,
    totalOrders,
    totalProducts,
    averageOrderValue,
    revenueTrend: monthlyBuckets.map((bucket) => ({ label: bucket.label, revenue: Number(bucket.revenue.toFixed(0)) })),
    orderTrend: monthlyBuckets.map((bucket) => ({ label: bucket.label, orders: bucket.orders })),
    topProducts: vendorProducts
      .map(p => ({
        ...p,
        sales: vendorOrders.reduce((sum, order) => {
          const item = order.items.find(i => i.productId === p.id);
          return sum + (item?.quantity || 0);
        }, 0),
      }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5),
    ordersByStatus: {
      pending: vendorOrders.filter(o => o.status === 'pending').length,
      processing: vendorOrders.filter(o => o.status === 'processing').length,
      shipped: vendorOrders.filter(o => o.status === 'shipped').length,
      delivered: vendorOrders.filter(o => o.status === 'delivered').length,
      cancelled: vendorOrders.filter(o => o.status === 'cancelled').length,
    },
  };
};

// Payments and disbursements
export const getPaymentRecords = async () => paymentRecords;
export const getDisbursementRecords = async () => disbursementRecords;

export const updateDisbursementStatus = async (
  id: string,
  status: DisbursementRecord["status"],
  payoutReference?: string,
) => {
  const idx = disbursementRecords.findIndex((d) => d.id === id);
  if (idx === -1) return null;

  const now = new Date();
  const current = disbursementRecords[idx];
  disbursementRecords[idx] = {
    ...current,
    status,
    payoutReference: payoutReference ?? current.payoutReference,
    paidOutAt: status === "paid" ? now : current.paidOutAt,
    updatedAt: now,
  };
  return disbursementRecords[idx];
};

export const scheduleDisbursement = async (id: string, scheduledFor: Date) => {
  const idx = disbursementRecords.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  disbursementRecords[idx] = {
    ...disbursementRecords[idx],
    scheduledFor,
    updatedAt: new Date(),
  };
  return disbursementRecords[idx];
};

export const getPayoutPreference = async (vendorId: string) => {
  return payoutPreferences.find((p) => p.vendorId === vendorId) ?? null;
};

export const upsertPayoutPreference = async (
  vendorId: string,
  payload: Omit<VendorPayoutPreference, "vendorId" | "updatedAt">,
) => {
  const next: VendorPayoutPreference = {
    vendorId,
    ...payload,
    nextPayoutDate: payload.nextPayoutDate ? new Date(payload.nextPayoutDate) : null,
    updatedAt: new Date(),
  };
  const idx = payoutPreferences.findIndex((p) => p.vendorId === vendorId);
  if (idx === -1) {
    payoutPreferences.push(next);
    return next;
  }
  payoutPreferences[idx] = next;
  return next;
};

export const getVendorFunds = async (vendorId: string) => {
  const vendor = await vendorsRepo.getVendorById(vendorId);
  const vendorOrders = orders.filter((order) =>
    order.items.some((item) => item.vendorId === vendorId),
  );

  const productGross = vendorOrders.reduce((sum, order) => {
    const subtotal = order.items
      .filter((item) => item.vendorId === vendorId)
      .reduce((acc, item) => acc + item.price * item.quantity, 0);
    return sum + subtotal;
  }, 0);

  const vendorPayments = paymentRecords.filter((p) => p.vendorId === vendorId);
  const serviceGross = vendorPayments
    .filter((p) => p.checkoutType === "service" && p.status === "succeeded")
    .reduce((sum, p) => sum + p.amount, 0);

  const totalGross = productGross + serviceGross;
  const estimatedFees = totalGross * 0.05;
  const netEarnings = totalGross - estimatedFees;

  const vendorDisbursements = disbursementRecords.filter((d) => d.vendorId === vendorId);
  const paidOut = vendorDisbursements
    .filter((d) => d.status === "paid")
    .reduce((sum, d) => sum + d.netAmount, 0);
  const pendingDisbursement = vendorDisbursements
    .filter((d) => ["pending_approval", "approved", "processing"].includes(d.status))
    .reduce((sum, d) => sum + d.netAmount, 0);

  const availableBalance = Math.max(0, netEarnings - paidOut - pendingDisbursement);
  const preference = await getPayoutPreference(vendorId);

  return {
    vendorId,
    vendorName: vendor?.name ?? "Vendor",
    summary: {
      productGross,
      serviceGross,
      totalGross,
      estimatedFees,
      netEarnings,
      paidOut,
      pendingDisbursement,
      availableBalance,
    },
    paymentHistory: vendorPayments,
    disbursements: vendorDisbursements,
    preference,
  };
};

// Analytics
export const getAnalytics = async () => {
  const products = await productsRepo.listProducts();
  const customers = await customersRepo.listCustomers();
  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const totalOrders = orders.length;
  const totalCustomers = customers.length;
  const totalProducts = products.length;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const now = new Date();
  const monthlyBuckets = Array.from({ length: 6 }).map((_, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleString("en-US", { month: "short" }),
      revenue: 0,
      orders: 0,
    };
  });

  orders.forEach((order) => {
    const d = new Date(order.createdAt);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const bucket = monthlyBuckets.find((item) => item.key === key);
    if (!bucket) return;
    bucket.revenue += order.total;
    bucket.orders += 1;
  });

  return {
    totalRevenue,
    totalOrders,
    totalCustomers,
    totalProducts,
    averageOrderValue,
    revenueTrend: monthlyBuckets.map((bucket) => ({ label: bucket.label, revenue: Number(bucket.revenue.toFixed(0)) })),
    orderTrend: monthlyBuckets.map((bucket) => ({ label: bucket.label, orders: bucket.orders })),
    ordersByStatus: {
      pending: orders.filter(o => o.status === 'pending').length,
      processing: orders.filter(o => o.status === 'processing').length,
      shipped: orders.filter(o => o.status === 'shipped').length,
      delivered: orders.filter(o => o.status === 'delivered').length,
      cancelled: orders.filter(o => o.status === 'cancelled').length,
    },
    topProducts: products
      .map(p => ({
        ...p,
        sales: orders.reduce((sum, order) => {
          const item = order.items.find(i => i.productId === p.id);
          return sum + (item?.quantity || 0);
        }, 0),
      }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5),
  };
};

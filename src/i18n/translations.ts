export type Language = 'en' | 'mr';

export interface TranslationDictionary {
  appName: string;
  languageToggleLabel: string;
  online: string;
  offline: string;
  syncingLabel: string;
  syncedLabel: string;

  // Product Editor
  addProduct: string;
  editProduct: string;
  productNameEn: string;
  productNameMr: string;
  variantsTitle: string;
  addVariant: string;
  sellingPriceLabel: string;
  stockQtyLabel: string;
  saveProduct: string;

  // Navigation Tabs
  tabNewBill: string;
  tabSalesHistory: string;
  tabCustomers: string;
  tabPurchaseHistory: string;

  // New Bill
  newBillTitle: string;
  selectProductHint: string;
  stockShort: string;
  inStock: string;
  pcs: string;
  chooseVariant: string;
  quantityLabel: string;
  wholeCountHint: string;
  addToBill: string;
  billItemsTitle: string;
  inlineSearchPlaceholder: string;
  emptyBillHint: string;
  removeItem: string;
  selectCustomer: string;
  walkInCustomer: string;
  customerSearchPlaceholder: string;
  addNewCustomerPrefix: string;
  optionalPhonePlaceholder: string;
  createAndSelectCustomer: string;
  flatDiscountLabel: string;
  flatDiscountPlaceholder: string;
  subtotal: string;
  discount: string;
  finalAmount: string;
  generateBill: string;
  discountExceedsSubtotal: string;
  addAtLeastOneItem: string;

  // UPI QR Modal
  upiModalTitle: string;
  billNumber: string;
  scanToPay: string;
  amountToPay: string;
  paidSoFar: string;
  remainingBalance: string;
  shareOnWhatsApp: string;
  markAsPaid: string;
  recordPartialPayment: string;
  payLater: string;
  enterReceivedAmount: string;
  confirmPartialPayment: string;
  invalidPartialAmount: string;
  partialExceedsBalance: string;
  closeModal: string;
  customerReadOnlyNote: string;

  // Statuses
  statusUnpaid: string;
  statusPartial: string;
  statusPaid: string;
  synced: string;
  pendingSync: string;

  // Sales & Payment History
  salesHistoryTitle: string;
  filterAll: string;
  noBillsYet: string;
  viewQrAndPay: string;
  collectPayment: string;
  paymentHistoryLabel: string;
  methodUpi: string;
  methodCash: string;
  totalSales: string;
  totalCollected: string;
  totalPending: string;

  // Purchase History
  purchaseHistoryTitle: string;
  addPurchase: string;
  supplierName: string;
  supplierPlaceholder: string;
  productLabel: string;
  variantLabel: string;
  quantityPurchased: string;
  unitCostLabel: string;
  totalCostLabel: string;
  savePurchase: string;
  cancel: string;
  noPurchasesYet: string;

  // Customers Page & Detail View
  customersTitle: string;
  searchCustomersPlaceholder: string;
  noCustomersFound: string;
  allPaidBadge: string;
  dueBadge: string;
  backToCustomers: string;
  lifetimeTab: string;
  monthlyTab: string;
  totalBillsCount: string;
  totalSpent: string;
  totalPaid: string;
  balanceDue: string;
  itemsPurchasedTitle: string;
  noItemsInPeriod: string;
  paymentsInPeriodTitle: string;
  noPaymentsInPeriod: string;
  followUpNotesTitle: string;
  followUpNotePlaceholder: string;
  saveNote: string;
  editNote: string;
  updateNote: string;
  noNotesYet: string;

  // Dormant Customer Mode keys
  previewingCustomer: string;
  totalBilled: string;
  myBillsTitle: string;
  customerPayNow: string;
}

export const translations: Record<Language, TranslationDictionary> = {
  en: {
    appName: 'supreme_bizz',
    languageToggleLabel: 'मराठी',
    online: 'Online',
    offline: 'Offline',
    syncingLabel: 'Syncing',
    syncedLabel: 'Synced',

    addProduct: '+ Product',
    editProduct: 'Edit Product',
    productNameEn: 'Product Name (EN)',
    productNameMr: 'Product Name (MR)',
    variantsTitle: 'Variants (Whole-Count)',
    addVariant: 'Add Variant',
    sellingPriceLabel: 'Price (₹)',
    stockQtyLabel: 'Stock',
    saveProduct: 'Save Product',

    tabNewBill: 'New Bill',
    tabSalesHistory: 'Sales',
    tabCustomers: 'Customers',
    tabPurchaseHistory: 'Purchases',

    newBillTitle: 'New Bill',
    selectProductHint: 'Tap a product to pick variant & qty',
    stockShort: 'Stk',
    inStock: 'Stock',
    pcs: 'pcs',
    chooseVariant: 'Choose Variant',
    quantityLabel: 'Quantity (whole pcs)',
    wholeCountHint: 'Whole-count pieces only',
    addToBill: 'Add to Bill',
    billItemsTitle: 'Bill Items',
    inlineSearchPlaceholder: 'Search & tap item to add...',
    emptyBillHint: 'No items yet. Tap a product or search above.',
    removeItem: 'Remove',
    selectCustomer: 'Customer',
    walkInCustomer: 'Walk-in Customer',
    customerSearchPlaceholder: 'Search or type new customer...',
    addNewCustomerPrefix: 'Add',
    optionalPhonePlaceholder: 'Phone (optional)',
    createAndSelectCustomer: 'Save & Select',
    flatDiscountLabel: 'Flat Discount (₹)',
    flatDiscountPlaceholder: '0',
    subtotal: 'Subtotal',
    discount: 'Discount',
    finalAmount: 'Final Amount',
    generateBill: 'Generate Bill',
    discountExceedsSubtotal: 'Discount cannot exceed subtotal',
    addAtLeastOneItem: 'Add at least one item to generate a bill',

    upiModalTitle: 'UPI Payment',
    billNumber: 'Bill',
    scanToPay: 'Scan with any UPI app to pay',
    amountToPay: 'Amount Due',
    paidSoFar: 'Paid',
    remainingBalance: 'Balance',
    shareOnWhatsApp: 'Share on WhatsApp',
    markAsPaid: 'Mark as Paid',
    recordPartialPayment: 'Partial Payment',
    payLater: 'Pay Later',
    enterReceivedAmount: 'Exact ₹ Received',
    confirmPartialPayment: 'Save Partial',
    invalidPartialAmount: 'Enter a valid amount greater than ₹0',
    partialExceedsBalance: 'Amount cannot exceed remaining balance',
    closeModal: 'Close',
    customerReadOnlyNote: 'Scan QR or tap WhatsApp to share receipt.',

    statusUnpaid: 'Unpaid',
    statusPartial: 'Partial',
    statusPaid: 'Paid',
    synced: 'Synced',
    pendingSync: 'Queued',

    salesHistoryTitle: 'Sales & Payments',
    filterAll: 'All',
    noBillsYet: 'No bills created yet.',
    viewQrAndPay: 'View QR',
    collectPayment: 'Collect / QR',
    paymentHistoryLabel: 'Payments',
    methodUpi: 'UPI',
    methodCash: 'Cash',
    totalSales: 'Sales',
    totalCollected: 'Collected',
    totalPending: 'Pending',

    purchaseHistoryTitle: 'Purchase History',
    addPurchase: 'Log Purchase',
    supplierName: 'Supplier Name',
    supplierPlaceholder: 'e.g. Shree Agro Traders',
    productLabel: 'Product',
    variantLabel: 'Variant',
    quantityPurchased: 'Quantity (pcs)',
    unitCostLabel: 'Unit Cost (₹)',
    totalCostLabel: 'Total Cost',
    savePurchase: 'Save Purchase',
    cancel: 'Cancel',
    noPurchasesYet: 'No purchase entries yet.',

    customersTitle: 'Customers',
    searchCustomersPlaceholder: 'Search customers by name or phone...',
    noCustomersFound: 'No matching customers.',
    allPaidBadge: 'Settled',
    dueBadge: 'Due',
    backToCustomers: 'Customers',
    lifetimeTab: 'Lifetime',
    monthlyTab: 'Monthly',
    totalBillsCount: 'Bills',
    totalSpent: 'Spent',
    totalPaid: 'Paid',
    balanceDue: 'Pending',
    itemsPurchasedTitle: 'Items Purchased',
    noItemsInPeriod: 'No items purchased in this period.',
    paymentsInPeriodTitle: 'Payments',
    noPaymentsInPeriod: 'No payments in this period.',
    followUpNotesTitle: 'Follow-Up Instructions',
    followUpNotePlaceholder: 'e.g. Take 1 spoon every morning with warm water — refill due in 30 days',
    saveNote: 'Save Note',
    editNote: 'Edit',
    updateNote: 'Update',
    noNotesYet: 'No follow-up instructions saved yet.',

    previewingCustomer: 'Viewing Customer',
    totalBilled: 'Total Billed',
    myBillsTitle: 'Your Bills & Payments',
    customerPayNow: 'Pay via UPI QR',
  },
  mr: {
    appName: 'supreme_bizz',
    languageToggleLabel: 'English',
    online: 'ऑनलाइन',
    offline: 'ऑफलाइन',
    syncingLabel: 'सिंक होत आहे',
    syncedLabel: 'सिंक झाले',

    addProduct: '+ उत्पादन',
    editProduct: 'उत्पादन बदला',
    productNameEn: 'उत्पादनाचे नाव (EN)',
    productNameMr: 'उत्पादनाचे नाव (MR)',
    variantsTitle: 'प्रकार (पूर्ण नग)',
    addVariant: 'प्रकार जोडा',
    sellingPriceLabel: 'किंमत (₹)',
    stockQtyLabel: 'साठा',
    saveProduct: 'उत्पादन जतन करा',

    tabNewBill: 'नवीन बिल',
    tabSalesHistory: 'विक्री',
    tabCustomers: 'ग्राहक',
    tabPurchaseHistory: 'खरेदी',

    newBillTitle: 'नवीन बिल',
    selectProductHint: 'प्रकार व संख्या निवडण्यासाठी उत्पादनावर टॅप करा',
    stockShort: 'साठा',
    inStock: 'साठा',
    pcs: 'नग',
    chooseVariant: 'प्रकार निवडा',
    quantityLabel: 'संख्या (पूर्ण नग)',
    wholeCountHint: 'फक्त पूर्ण नगांमध्ये संख्या भरा',
    addToBill: 'बिलात जोडा',
    billItemsTitle: 'बिलातील वस्तू',
    inlineSearchPlaceholder: 'वस्तू शोधा आणि टॅप करून जोडा...',
    emptyBillHint: 'अद्याप वस्तू नाहीत. वर टॅप करा किंवा शोधा.',
    removeItem: 'काढा',
    selectCustomer: 'ग्राहक',
    walkInCustomer: 'रोख ग्राहक',
    customerSearchPlaceholder: 'ग्राहक शोधा किंवा नवीन नाव लिहा...',
    addNewCustomerPrefix: 'जोडा',
    optionalPhonePlaceholder: 'मोबाईल (ऐच्छिक)',
    createAndSelectCustomer: 'जतन करून निवडा',
    flatDiscountLabel: 'थेट सूट (₹)',
    flatDiscountPlaceholder: '0',
    subtotal: 'एकूण रक्कम',
    discount: 'सूट',
    finalAmount: 'अंतिम देय रक्कम',
    generateBill: 'बिल तयार करा',
    discountExceedsSubtotal: 'सूट एकूण रकमेपेक्षा जास्त असू शकत नाही',
    addAtLeastOneItem: 'बिल तयार करण्यासाठी किमान एक वस्तू जोडा',

    upiModalTitle: 'UPI पेमेंट',
    billNumber: 'बिल',
    scanToPay: 'पेमेंटसाठी कोणत्याही UPI अ‍ॅपने स्कॅन करा',
    amountToPay: 'देय रक्कम',
    paidSoFar: 'भरलेले',
    remainingBalance: 'बाकी',
    shareOnWhatsApp: 'WhatsApp वर पाठवा',
    markAsPaid: 'पूर्ण पैसे मिळाले',
    recordPartialPayment: 'अंशतः पेमेंट',
    payLater: 'नंतर भरा',
    enterReceivedAmount: 'मिळालेली अचूक रक्कम (₹)',
    confirmPartialPayment: 'जतन करा',
    invalidPartialAmount: '₹0 पेक्षा जास्त अचूक रक्कम भरा',
    partialExceedsBalance: 'रक्कम बाकी रकमेपेक्षा जास्त असू शकत नाही',
    closeModal: 'बंद करा',
    customerReadOnlyNote: 'पेमेंट करण्यासाठी QR स्कॅन करा किंवा पावती पाठवा.',

    statusUnpaid: 'बाकी',
    statusPartial: 'अंशतः',
    statusPaid: 'जमा',
    synced: 'सिंक झाले',
    pendingSync: 'प्रतीक्षेत',

    salesHistoryTitle: 'विक्री व पेमेंट',
    filterAll: 'सर्व',
    noBillsYet: 'अद्याप कोणतेही बिल तयार केलेले नाही.',
    viewQrAndPay: 'QR पहा',
    collectPayment: 'पेमेंट / QR',
    paymentHistoryLabel: 'पेमेंट्स',
    methodUpi: 'UPI',
    methodCash: 'रोख',
    totalSales: 'विक्री',
    totalCollected: 'जमा',
    totalPending: 'बाकी',

    purchaseHistoryTitle: 'खरेदी इतिहास',
    addPurchase: 'खरेदी नोंदवा',
    supplierName: 'पुरवठादाराचे नाव',
    supplierPlaceholder: 'उदा. श्री अ‍ॅग्रो ट्रेडर्स',
    productLabel: 'उत्पादन',
    variantLabel: 'प्रकार',
    quantityPurchased: 'संख्या (नग)',
    unitCostLabel: 'प्रति नग दर (₹)',
    totalCostLabel: 'एकूण खर्च',
    savePurchase: 'खरेदी जतन करा',
    cancel: 'रद्द करा',
    noPurchasesYet: 'अद्याप कोणतीही खरेदी नोंद नाही.',

    customersTitle: 'ग्राहक',
    searchCustomersPlaceholder: 'नाव किंवा फोनने ग्राहक शोधा...',
    noCustomersFound: 'ग्राहक सापडला नाही.',
    allPaidBadge: 'निरंक',
    dueBadge: 'बाकी',
    backToCustomers: 'ग्राहक यादी',
    lifetimeTab: 'एकूण',
    monthlyTab: 'मासिक',
    totalBillsCount: 'बिले',
    totalSpent: 'एकूण खरेदी',
    totalPaid: 'भरलेले',
    balanceDue: 'बाकी',
    itemsPurchasedTitle: 'खरेदी केलेल्या वस्तू',
    noItemsInPeriod: 'या कालावधीत कोणतीही खरेदी नाही.',
    paymentsInPeriodTitle: 'पेमेंट नोंदी',
    noPaymentsInPeriod: 'या कालावधीत कोणतेही पेमेंट नाही.',
    followUpNotesTitle: 'वापर व फॉलो-अप सूचना',
    followUpNotePlaceholder: 'उदा. रोज सकाळी कोमट पाण्यात १ चमचा घ्या — ३० दिवसांत पुन्हा भरा',
    saveNote: 'सूचना जतन करा',
    editNote: 'बदला',
    updateNote: 'अद्यतनित करा',
    noNotesYet: 'अद्याप कोणत्याही सूचना जतन केलेल्या नाहीत.',

    previewingCustomer: 'ग्राहक दृश्य',
    totalBilled: 'एकूण बिल',
    myBillsTitle: 'तुमची बिले व पेमेंट',
    customerPayNow: 'UPI QR ने भरा',
  },
};

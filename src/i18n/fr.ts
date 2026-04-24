const fr = {
  // Direction
  dir: "ltr" as const,
  locale: "fr-MA",

  // Navbar
  nav: {
    home: "Accueil",
    categories: "Catégories",
    deals: "Offres",
    stores: "Boutiques",
    services: "Services",
    businessTypes: "Types d'activités",
    allProducts: "Tous les produits",
    trackOrder: "Suivre commande",
    myOrders: "Mes commandes",
    sellOnSouk: "Vendre sur Souk-HN",
    search: "Rechercher",
    searchPlaceholder: "Rechercher produits, marques, catégories...",
    searchShort: "Rechercher...",
    messages: "Messages",
    wishlist: "Favoris",
    cart: "Panier",
    myAccount: "Mon compte",
    login: "Connexion",
    loginFull: "Se connecter",
    logout: "Déconnexion",
    deliverTo: "Livrer à",
    morocco: "Maroc",
    sellerPanel: "Tableau vendeur",
    staffPanel: "Tableau employé",
    supplierPanel: "Tableau fournisseur",
    serviceProviderPanel: "Tableau prestataire",
    supervisorPanel: "Tableau superviseur",
    adminPanel: "Tableau admin",
  },

  // Footer
  footer: {
    description: "Votre marketplace préférée. Livraison rapide, meilleurs prix et une expérience d'achat sécurisée.",
    shop: "Acheter",
    allProducts: "Tous les produits",
    categories: "Catégories",
    deals: "Offres",
    stores: "Boutiques",
    services: "Services",
    businessTypes: "Types d'activités",
    myAccount: "Mon compte",
    login: "Se connecter",
    register: "Créer un compte",
    trackOrder: "Suivre commande",
    sellOnSouk: "Vendre sur Souk-HN",
    registerServiceProvider: "S'inscrire comme prestataire",
    registerDriver: "S'inscrire comme livreur",
    adminPortals: "Portails d'administration",
    superAdminLogin: "Admin général",
    adminLogin: "Admin",
    supervisorLogin: "Superviseur",
    staffLogin: "Employés",
    distributorLogin: "Distributeurs",
    warehouseLogin: "Entrepôt",
    serviceProviderLogin: "Prestataires",
    driverLogin: "Livreurs",
    contactUs: "Nous contacter",
    visitors: "Visiteurs",
    copyright: "© 2026 Souk-HN. Tous droits réservés.",
  },

  // Hero Banner
  hero: {
    slides: [
      {
        title: "Soldes de fin de saison",
        subtitle: "Jusqu'à 70% de réduction",
        description: "Découvrez les derniers produits à des prix imbattables",
        cta: "Acheter maintenant",
      },
      {
        title: "Dernières nouveautés tech",
        subtitle: "iPhone 15 Pro Max",
        description: "Découvrez les derniers gadgets et appareils électroniques",
        cta: "Découvrir",
      },
      {
        title: "Nouvelle collection mode",
        subtitle: "Collection Printemps 2026",
        description: "Les dernières tendances aux meilleurs prix",
        cta: "Voir la mode",
      },
    ],
  },

  // Category Grid
  categoryGrid: {
    title: "Acheter par catégorie",
    viewAll: "Voir tout",
    categories: [
      { label: "Électronique" },
      { label: "Mode homme" },
      { label: "Mode femme" },
      { label: "Maison & Cuisine" },
      { label: "Beauté & Soins" },
      { label: "Sport" },
      { label: "Jouets" },
      { label: "Ustensiles cuisine" },
    ],
  },

  // Flash Deals
  flashDeals: {
    title: "Ventes flash",
    endsIn: "Se termine dans",
    viewAll: "Voir tout",
  },

  // Product Card
  product: {
    addToCart: "Ajouter au panier",
    currency: "MAD",
  },

  // Product Section
  productSection: {
    viewAll: "Voir tout",
    bestSellers: "Meilleures ventes",
    newArrivals: "Nouveautés",
    bestPrices: "Meilleurs prix",
  },

  // Promo Banners
  promo: {
    features: [
      { title: "Livraison rapide", desc: "Livraison le jour même" },
      { title: "Paiement sécurisé", desc: "Protection totale des données" },
      { title: "Retour gratuit", desc: "Sous 30 jours" },
      { title: "Support 24/7", desc: "Service client continu" },
    ],
    banners: [
      { title: "Devenez vendeur", desc: "Commencez à vendre vos produits sur Souk-HN" },
      { title: "Suivre commande", desc: "Suivez votre commande à tout moment" },
    ],
  },

  // Index page
  index: {
    shoppingCart: "Panier",
    cartEmpty: "Le panier est vide",
    total: "Total",
    checkout: "Passer commande",
    specialOffer: "Offre spéciale",
    limitedTime: "Durée limitée !",
    shopDeals: "Voir les offres",
    featuredStores: "Boutiques vedettes",
  },

  // Cart page
  cart: {
    title: "Panier",
    items: "articles",
    empty: "Votre panier est vide",
    startShopping: "Commencer vos achats",
    clearCart: "Vider le panier",
    orderSummary: "Résumé de commande",
    subtotal: "Sous-total",
    shipping: "Livraison",
    free: "Gratuit",
    total: "Total",
    proceedToCheckout: "Passer commande",
    continueShopping: "Continuer vos achats",
  },

  // Checkout page
  checkout: {
    cartEmpty: "Votre panier est vide",
    continueShopping: "Continuer vos achats",
    backToCart: "Retour au panier",
    steps: ["Livraison", "Paiement", "Vérification"],
    shippingAddress: "Adresse de livraison",
    firstName: "Prénom",
    lastName: "Nom",
    email: "E-mail",
    phone: "Téléphone",
    address: "Adresse",
    city: "Ville",
    state: "Région",
    zip: "Code postal",
    country: "Pays",
    continueToPayment: "Continuer au paiement",
    paymentDetails: "Détails de paiement",
    cardNumber: "Numéro de carte",
    cardName: "Nom sur la carte",
    expiry: "Expiration",
    cvv: "CVV",
    back: "Retour",
    reviewOrder: "Vérifier la commande",
    qty: "Qté",
    placeOrder: "Confirmer la commande",
    orderSummary: "Résumé de commande",
    subtotal: "Sous-total",
    shipping: "Livraison",
    tax: "Taxe",
    total: "Total",
    freeShipping: "Gratuit",
    addMoreForFree: "Ajoutez {amount} de plus pour la livraison gratuite !",
  },

  // Catalog page
  catalog: {
    allProducts: "Tous les produits",
    products: "Produits",
    product: "produit",
    searchPlaceholder: "Rechercher des produits...",
    all: "Tout",
    noProducts: "Aucun produit disponible.",
  },

  // Categories page
  categoriesPage: {
    title: "Toutes les catégories",
    browse: "Parcourir {count} catégories de produits",
    noCategories: "Aucune catégorie disponible",
  },

  // Deals page
  deals: {
    title: "Offres du jour",
    subtitle: "Des prix imbattables, pour une durée limitée !",
    dailyRenew: "Les offres se renouvellent quotidiennement",
    flashSales: "Ventes flash",
    lowestPrices: "Prix les plus bas",
    topRated: "⭐ Les mieux notés",
    noDeals: "Aucune offre disponible",
  },

  // Stores page
  stores: {
    title: "Boutiques",
    count: "{count} boutiques sur Souk-HN",
    searchPlaceholder: "Rechercher une boutique...",
    allActivities: "Toutes les activités",
    filterByActivity: "Filtrer par activité",
    loading: "Chargement...",
    noStores: "Aucune boutique trouvée",
    uncategorized: "Non classé",
  },

  // Wishlist page
  wishlistPage: {
    title: "Favoris",
    clearAll: "Tout supprimer",
    empty: "Votre liste de favoris est vide",
    emptyDesc: "Parcourez les produits et ajoutez vos favoris",
  },

  // Tracking page
  tracking: {
    title: "Suivre votre commande",
    subtitle: "Entrez votre numéro de commande pour voir le statut de livraison.",
    placeholder: "Ex: ORD-ABC123",
    track: "Suivre",
    order: "Commande",
    steps: [
      { label: "En traitement" },
      { label: "Expédié" },
      { label: "En livraison" },
      { label: "Livré" },
    ],
    pending: "En attente",
  },

  // Product Detail
  productDetail: {
    home: "Accueil",
    catalog: "Catalogue",
    notFound: "Produit introuvable",
    backToCatalog: "Retour au catalogue",
    color: "Couleur",
    choose: "Choisir",
    size: "Taille",
    addToCart: "Ajouter au panier",
    freeShipping: "Livraison gratuite",
    warranty: "Garantie 2 ans",
    returns: "Retour 30 jours",
    relatedProducts: "Produits similaires",
  },

  // Services page
  servicesPage: {
    title: "Annuaire des services",
    subtitle: "Trouvez des prestataires professionnels dans votre région",
    searchPlaceholder: "Rechercher un service...",
    allCategories: "Toutes les catégories",
    category: "Catégorie",
    allCities: "Toutes les villes",
    city: "Ville",
    noServices: "Aucun service disponible",
    registerAsProvider: "S'inscrire comme prestataire",
    priceTypes: {
      fixed: "Prix fixe",
      hourly: "À l'heure",
      negotiable: "Négociable",
    },
  },

  // Business Types page
  businessTypesPage: {
    title: "Types d'activités",
    subtitle: "Parcourez plus de {count} types d'activités sur Souk-HN",
    searchPlaceholder: "Rechercher un type d'activité...",
    results: "résultat(s)",
    backToAll: "Retour à tous les groupes",
    subdivision: "section",
    subCategories: "sous-catégorie",
    typeMode: {
      products: "Produits",
      services: "Services",
      both: "Produits et services",
    },
  },

  // Order Confirmation
  orderConfirmation: {
    title: "Commande confirmée !",
    thankYou: "Merci pour votre achat. Votre commande a été enregistrée",
    orderSummary: "Résumé de commande",
    total: "Total",
    trackOrder: "Suivre la commande",
    continueShopping: "Continuer vos achats",
  },

  // Not Found page
  notFound: {
    title: "404",
    message: "Page introuvable",
    backHome: "Retour à l'accueil",
  },

  // Login page
  login: {
    title: "Se connecter",
    email: "E-mail",
    password: "Mot de passe",
    submit: "Connexion",
    loading: "Connexion en cours...",
    forgotPassword: "Mot de passe oublié ?",
    noAccount: "Pas de compte ?",
    register: "Inscrivez-vous",
    resendVerification: "Renvoyer l'email de vérification",
  },

  // Register page
  register: {
    title: "Créer un nouveau compte",
    fullName: "Nom complet",
    email: "E-mail",
    phone: "Téléphone",
    city: "Ville",
    address: "Adresse",
    password: "Mot de passe",
    confirmPassword: "Confirmer le mot de passe",
    submit: "Créer un compte",
    loading: "Inscription en cours...",
    hasAccount: "Déjà un compte ?",
    login: "Se connecter",
    sellOnSouk: "Vous voulez vendre ? Inscrivez-vous comme vendeur",
  },

  // Common
  common: {
    loading: "Chargement...",
    error: "Une erreur est survenue",
    save: "Enregistrer",
    cancel: "Annuler",
    delete: "Supprimer",
    edit: "Modifier",
    close: "Fermer",
    confirm: "Confirmer",
    yes: "Oui",
    no: "Non",
  },
};

export default fr;

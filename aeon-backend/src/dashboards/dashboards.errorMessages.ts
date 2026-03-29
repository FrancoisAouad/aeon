/* eslint-disable prettier/prettier */
export default () => ({
  dashboardDataError: {
    status: 500,
    errorCode: 'aggregationFailed',
    errorMessage: {
      en: 'Failed to aggregate dashboard metrics. Please try again later.',
      fr: 'Échec de l’agrégation des mesures du tableau de bord. Veuillez réessayer plus tard.',
      ar: 'فشل تجميع مقاييس لوحة التحكم. يرجى المحاولة مرة أخرى لاحقاً.',
    },
  },
  invalidDateRange: {
    status: 400,
    errorCode: 'invalidRange',
    errorMessage: {
      en: 'The requested date range is invalid or too large.',
      fr: 'La plage de dates demandée est invalide ou trop large.',
      ar: 'نطاق التاريخ المطلوب غير صالح أو كبير جداً.',
    },
  },
  internalError: {
    status: 500,
    errorCode: 'internalError',
    errorMessage: {
      en: 'An internal monitoring service error occurred',
      fr: "Une erreur interne du service de surveillance s'est produite",
      ar: 'حدث خطأ داخلي في خدمة المراقبة',
    },
  },
});

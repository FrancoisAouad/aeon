export default () => ({
  alarmAlreadyExists: {
    status: 409,
    errorCode: 'conflict',
    errorMessage: {
      en: 'An alarm with this configuration already exists',
      fr: 'Une alarme avec cette configuration existe déjà',
      ar: 'هذا التنبيه موجود بالفعل',
    },
  },
  alarmNotFound: {
    status: 404,
    errorCode: 'notFound',
    errorMessage: {
      en: 'Alarm not found',
      fr: 'Alarme non trouvée',
      ar: 'لم يتم العثور على التنبيه',
    },
  },
  alarmUpdateFailed: {
    status: 400,
    errorCode: 'updateFailed',
    errorMessage: {
      en: 'Failed to update alarm. Please check your parameters.',
      fr: "Échec de la mise à jour de l'alarme. Veuillez vérifier vos paramètres.",
      ar: 'فشل تحديث التنبيه. يرجى التحقق من المدخلات.',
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

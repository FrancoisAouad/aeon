{{/*
backend.dbEnv - the Postgres connection parts, shared by the migration
initContainer and the app container. Prisma reads only DB_URL (see
schema.prisma), but the password comes from a Secret, so DB_URL is assembled
from these at container start rather than being set directly.
*/}}
{{- define "backend.dbEnv" -}}
- name: DB_HOST
  value: {{ .Values.dependencies.postgresHost | quote }}
- name: DB_PORT
  value: {{ .Values.dependencies.postgresPort | quote }}
- name: DB_NAME
  value: {{ .Values.dependencies.postgresDatabase | quote }}
- name: DB_SCHEMA
  value: {{ .Values.dependencies.postgresSchema | quote }}
- name: DB_USER
  value: {{ .Values.dependencies.postgresUser | quote }}
- name: DB_PASSWORD
  valueFrom:
    secretKeyRef:
      name: {{ .Values.dependencies.postgresSecretName }}
      key: {{ .Values.dependencies.postgresSecretKey }}
{{- end -}}

{{/*
backend.dbUrl - shell snippet exporting DB_URL from the parts above.
*/}}
{{- define "backend.dbUrl" -}}
export DB_URL="postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}?schema=${DB_SCHEMA}&{{ .params }}"
{{- end -}}

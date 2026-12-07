const connectionString = process.env.APPLICATIONINSIGHTS_CONNECTION_STRING

if (connectionString) {
  process.env.OTEL_SERVICE_NAME ??= 'lumia'
  const { useAzureMonitor } = await import('@azure/monitor-opentelemetry')
  useAzureMonitor({
    azureMonitorExporterOptions: { connectionString },
    instrumentationOptions: {
      http: { enabled: true },
      postgreSql: { enabled: true },
    },
  })
}

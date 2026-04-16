import 'reflect-metadata';
import { initializeApp } from './app';
import { loadDDL } from './scripts/load-ddl';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    const app = await initializeApp();

    // Cargar DDL automáticamente si la BD está vacía
    await loadDDL();

    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
      console.log(`🌐 API URL: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
};

startServer();

import 'reflect-metadata';
import { AppDataSource } from '../database/data-source';
import { Role, RoleType } from '../entities/Role';
import { User } from '../entities/User';
import { School } from '../entities/School';
import * as bcrypt from 'bcryptjs';

/**
 * Script para cargar el DDL de la BD
 * Se ejecuta automáticamente al iniciar el servidor si la BD está vacía
 * También puede usarse manual: npx ts-node src/scripts/load-ddl.ts
 */

export async function loadDDL() {
  try {
    // Si la BD no está inicializada, inicializarla (modo manual)
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      console.log('✅ Conexión a base de datos establecida\n');
    }

    // ══════════════════════════════════════════════════════
    // 1. CREAR ROLES
    // ══════════════════════════════════════════════════════
    console.log('📋 Creando roles...');
    const roleRepo = AppDataSource.getRepository(Role);
    
    const roleData = [
      { nombre: RoleType.DIRECTOR, descripcion: 'Director del programa' },
      { nombre: RoleType.DOCENTE, descripcion: 'Profesor que gestiona planes de mejoramiento' },
      { nombre: RoleType.DECANO, descripcion: 'Decano de la facultad' },
      { nombre: RoleType.ADMIN, descripcion: 'Administrador del sistema' }
    ];

    const roles: Record<string, Role> = {};
    
    for (const rd of roleData) {
      const existing = await roleRepo.findOne({ where: { nombre: rd.nombre } });
      if (existing) {
        roles[rd.nombre] = existing;
        console.log(`   ℹ️  ${rd.nombre} ya existe`);
      } else {
        const role = roleRepo.create(rd);
        await roleRepo.save(role);
        roles[rd.nombre] = role;
        console.log(`   ✅ ${rd.nombre} creado`);
      }
    }

    // ══════════════════════════════════════════════════════
    // 2. CREAR ESCUELA/FACULTAD
    // ══════════════════════════════════════════════════════
    console.log('\n🏫 Creando facultad...');
    const schoolRepo = AppDataSource.getRepository(School);
    
    let school = await schoolRepo.findOne({ where: {} });
    
    if (!school) {
      school = schoolRepo.create({
        nombre: 'Facultad de Tecnología',
        direccion: 'Sede Principal',
        decano: null,
        emailDecano: null,
        departamentos: null
      });
      await schoolRepo.save(school);
      console.log(`   ✅ Facultad creada: ${school.nombre}`);
    } else {
      console.log(`   ℹ️  Facultad ya existe: ${school.nombre}`);
    }

    // ══════════════════════════════════════════════════════
    // 3. CREAR USUARIOS SEGÚN DDL
    // ══════════════════════════════════════════════════════
    console.log('\n👥 Creando usuarios...');
    const userRepo = AppDataSource.getRepository(User);

    const usersData = [
      {
        email: 'director@usantoto.edu.co',
        password: 'director123',
        nombre: 'Tadeas',
        apellido: 'Burnell',
        role: RoleType.DIRECTOR
      },
      {
        email: 'docente@usantoto.edu.co',
        password: 'docente123',
        nombre: 'Diego',
        apellido: 'Bella',
        role: RoleType.DOCENTE
      },
      {
        email: 'decano@usantoto.edu.co',
        password: 'decano123',
        nombre: 'Luz',
        apellido: 'Granado',
        role: RoleType.DECANO
      },
      {
        email: 'administrador@usantoto.edu.co',
        password: 'administrador123',
        nombre: 'Miguel',
        apellido: 'Alfonso',
        role: RoleType.ADMIN
      }
    ];

    for (const ud of usersData) {
      const existing = await userRepo.findOne({ where: { email: ud.email } });
      if (existing) {
        console.log(`   ℹ️  ${ud.email} ya existe`);
      } else {
        const hashedPassword = await bcrypt.hash(ud.password, 10);
        const user = userRepo.create({
          email: ud.email,
          nombre: ud.nombre,
          apellido: ud.apellido,
          password: hashedPassword,
          roleId: roles[ud.role].id,
          schoolId: school.id,
          activo: true
        });
        await userRepo.save(user);
        console.log(`   ✅ ${ud.email} creado`);
      }
    }

    console.log('\n✅ DDL cargado exitosamente\n');
    console.log('═══════════════════════════════════════════');
    console.log('📋 CREDENCIALES DE USUARIOS:');
    console.log('═══════════════════════════════════════════\n');
    
    usersData.forEach(u => {
      console.log(`📧 ${u.email}`);
      console.log(`   👤 Nombre: ${u.nombre} ${u.apellido}`);
      console.log(`   🔐 Contraseña: ${u.password}`);
      console.log(`   👨‍💼 Rol: ${u.role}\n`);
    });

    // Solo destruir si fue iniciada manualmente
    if (!AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  } catch (error) {
    console.error('❌ Error cargando DDL:', error);
    throw error;
  }
}

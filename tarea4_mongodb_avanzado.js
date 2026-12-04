// ============================================================================
// TAREA 4 - EVALUACIÓN FINAL - BASES DE DATOS NoSQL
// Curso: Gestión y Almacenamiento de Datos (203008068) - UNAD
// Base de datos: hotel_analytics
//
// Ejecución:  mongosh tarea4_mongodb_avanzado.js
//        o :  load("tarea4_mongodb_avanzado.js")  desde mongosh
// ============================================================================

// Seleccionar la base de datos (equivalente a "use hotel_analytics", pero
// válido dentro de un archivo .js)
db = db.getSiblingDB("hotel_analytics");

// Limpieza previa para que el script se pueda ejecutar varias veces
db.huespedes.drop();
db.hoteles.drop();
db.comentarios_por_pais.drop();

// ============================================================================
// PASO 1: MODELO DOCUMENTAL (EMBEBIDO Y REFERENCIADO)
// ============================================================================

// 1.1 Huéspedes: colección independiente (modelo REFERENCIADO)
db.huespedes.insertMany([
  { _id: ObjectId("60c72b2f9b1d8b2bad000001"), nombre: "Carlos Mendoza", pais: "Colombia",       pasaporte: "ABC12345" },
  { _id: ObjectId("60c72b2f9b1d8b2bad000002"), nombre: "Ana Gomez",      pais: "Argentina",      pasaporte: "XYZ98765" },
  { _id: ObjectId("60c72b2f9b1d8b2bad000003"), nombre: "John Doe",       pais: "Estados Unidos", pasaporte: "USA55442" },
  { _id: ObjectId("60c72b2f9b1d8b2bad000004"), nombre: "Laura Restrepo", pais: "Colombia",       pasaporte: "COL77881" },
  { _id: ObjectId("60c72b2f9b1d8b2bad000005"), nombre: "Martín Pérez",   pais: "Argentina",      pasaporte: "ARG33214" },
  { _id: ObjectId("60c72b2f9b1d8b2bad000006"), nombre: "Emily Clark",    pais: "Estados Unidos", pasaporte: "USA90817" }
]);

// 1.2 Hoteles: habitaciones y comentarios EMBEBIDOS; el comentario solo
//     guarda huesped_id como referencia a la colección huespedes
db.hoteles.insertMany([
  {
    _id: ObjectId("60c72b2f9b1d8b2bad111111"),
    nombre: "Hotel Gran Riviera",
    ciudad: "Cartagena",
    estrellas: 5,
    habitaciones: [
      { numero: 101, tipo: "Suite",    precio: 250.00 },
      { numero: 102, tipo: "Estándar", precio: 120.00 }
    ],
    comentarios: [
      {
        huesped_id: ObjectId("60c72b2f9b1d8b2bad000001"),
        texto: "El hotel es hermoso y muy limpio. El servicio fue excelente.",
        palabras_positivas: ["hermoso", "limpio", "excelente"],
        palabras_negativas: [],
        score_neto: 3,
        fecha: ISODate("2026-01-15T00:00:00Z")
      },
      {
        huesped_id: ObjectId("60c72b2f9b1d8b2bad000003"),
        texto: "La habitación Suite era cómoda pero el servicio en recepción fue lento.",
        palabras_positivas: ["cómoda"],
        palabras_negativas: ["lento"],
        score_neto: 0,
        fecha: ISODate("2026-02-10T00:00:00Z")
      },
      {
        huesped_id: ObjectId("60c72b2f9b1d8b2bad000005"),
        texto: "Excelente ubicación y personal amable, aunque el desayuno fue caro.",
        palabras_positivas: ["excelente", "amable"],
        palabras_negativas: ["caro"],
        score_neto: 1,
        fecha: ISODate("2026-03-02T00:00:00Z")
      }
    ]
  },
  {
    _id: ObjectId("60c72b2f9b1d8b2bad222222"),
    nombre: "EcoHostal Paraíso",
    ciudad: "Santa Marta",
    estrellas: 3,
    habitaciones: [
      { numero: 1, tipo: "Cabaña", precio: 80.00 },
      { numero: 2, tipo: "Suite",  precio: 190.00 }
    ],
    comentarios: [
      {
        huesped_id: ObjectId("60c72b2f9b1d8b2bad000002"),
        texto: "Un hotel muy ruidoso y sucio. Pésimo servicio.",
        palabras_positivas: [],
        palabras_negativas: ["ruidoso", "sucio", "pésimo"],
        score_neto: -3,
        fecha: ISODate("2026-01-18T00:00:00Z")
      },
      {
        huesped_id: ObjectId("60c72b2f9b1d8b2bad000004"),
        texto: "El baño estaba sucio, pero la playa es tranquila.",
        palabras_positivas: ["tranquila"],
        palabras_negativas: ["sucio"],
        score_neto: 0,
        fecha: ISODate("2026-02-22T00:00:00Z")
      }
    ]
  },
  {
    _id: ObjectId("60c72b2f9b1d8b2bad333333"),
    nombre: "Hotel Andino Plaza",
    ciudad: "Medellín",
    estrellas: 4,
    habitaciones: [
      { numero: 201, tipo: "Suite", precio: 180.00 },
      { numero: 202, tipo: "Doble", precio: 110.00 }
    ],
    comentarios: [
      {
        huesped_id: ObjectId("60c72b2f9b1d8b2bad000006"),
        texto: "Excelente atención, habitación moderna y limpia.",
        palabras_positivas: ["excelente", "moderna", "limpia"],
        palabras_negativas: [],
        score_neto: 3,
        fecha: ISODate("2026-03-11T00:00:00Z")
      },
      {
        huesped_id: ObjectId("60c72b2f9b1d8b2bad000004"),
        texto: "Cómodo y céntrico, aunque el wifi fue lento.",
        palabras_positivas: ["cómodo", "céntrico"],
        palabras_negativas: ["lento"],
        score_neto: 1,
        fecha: ISODate("2026-04-05T00:00:00Z")
      }
    ]
  }
]);

print("Huéspedes insertados: " + db.huespedes.countDocuments());
print("Hoteles insertados:   " + db.hoteles.countDocuments());

// ============================================================================
// PASO 2: PIPELINES DE AGREGACIÓN (AGGREGATION FRAMEWORK)
// ============================================================================

// ---------------------------------------------------------------------------
// REQUERIMIENTO 1: comentarios de UN hotel específico con el nombre real del
// huésped, cruzando con la colección huespedes ($lookup)
// ---------------------------------------------------------------------------
print("\n--- REQUERIMIENTO 1: Comentarios del 'Hotel Gran Riviera' con nombre del huésped ($lookup) ---");
printjson(db.hoteles.aggregate([
  { $match: { nombre: "Hotel Gran Riviera" } },
  { $unwind: "$comentarios" },
  {
    $lookup: {
      from: "huespedes",
      localField: "comentarios.huesped_id",
      foreignField: "_id",
      as: "huesped_info"
    }
  },
  { $unwind: "$huesped_info" },
  {
    $project: {
      _id: 0,
      hotel: "$nombre",
      huesped: "$huesped_info.nombre",
      pais_origen: "$huesped_info.pais",
      comentario: "$comentarios.texto",
      score: "$comentarios.score_neto",
      fecha: "$comentarios.fecha"
    }
  },
  { $sort: { fecha: 1 } }
]).toArray());

// ---------------------------------------------------------------------------
// REQUERIMIENTO 2: score_neto promedio por hotel, de mayor a menor
// ---------------------------------------------------------------------------
print("\n--- REQUERIMIENTO 2: Promedio de satisfacción por hotel ---");
printjson(db.hoteles.aggregate([
  { $unwind: "$comentarios" },
  {
    $group: {
      _id: "$nombre",
      satisfaccion_promedio: { $avg: "$comentarios.score_neto" },
      total_comentarios: { $sum: 1 }
    }
  },
  {
    $project: {
      _id: 0,
      hotel: "$_id",
      satisfaccion_promedio: { $round: ["$satisfaccion_promedio", 2] },
      total_comentarios: 1
    }
  },
  { $sort: { satisfaccion_promedio: -1 } }
]).toArray());

// ---------------------------------------------------------------------------
// REQUERIMIENTO 3: hoteles con habitaciones "Suite" por debajo de un umbral
// ---------------------------------------------------------------------------
var UMBRAL_PRECIO = 200.00;
print("\n--- REQUERIMIENTO 3: Hoteles con Suite de precio menor a " + UMBRAL_PRECIO + " ---");
printjson(db.hoteles.aggregate([
  { $unwind: "$habitaciones" },
  {
    $match: {
      "habitaciones.tipo": "Suite",
      "habitaciones.precio": { $lt: UMBRAL_PRECIO }
    }
  },
  {
    $project: {
      _id: 0,
      hotel: "$nombre",
      ciudad: "$ciudad",
      numero_habitacion: "$habitaciones.numero",
      tipo_habitacion: "$habitaciones.tipo",
      precio: "$habitaciones.precio"
    }
  },
  { $sort: { precio: 1 } }
]).toArray());

// ---------------------------------------------------------------------------
// REQUERIMIENTO 4: cuántas veces aparecen "sucio" y "excelente" en toda la
// cadena. Se unen los arrays de palabras positivas y negativas de cada
// comentario y se descomponen con $unwind.
// ---------------------------------------------------------------------------
print("\n--- REQUERIMIENTO 4: Frecuencia global de las palabras 'sucio' y 'excelente' ---");
printjson(db.hoteles.aggregate([
  { $unwind: "$comentarios" },
  {
    $project: {
      _id: 0,
      palabra: {
        $concatArrays: [
          "$comentarios.palabras_positivas",
          "$comentarios.palabras_negativas"
        ]
      }
    }
  },
  { $unwind: "$palabra" },
  { $match: { palabra: { $in: ["sucio", "excelente"] } } },
  { $group: { _id: "$palabra", frecuencia_total: { $sum: 1 } } },
  { $project: { _id: 0, palabra: "$_id", frecuencia_total: 1 } },
  { $sort: { frecuencia_total: -1 } }
]).toArray());

// ============================================================================
// PASO 3: PROCESAMIENTO DISTRIBUIDO CON MAP-REDUCE
// ============================================================================
// Las funciones map/reduce se ejecutan sobre UNA colección y no pueden
// consultar otra. Como el país vive en la colección referenciada huespedes,
// primero se materializa una colección de trabajo con un documento por
// comentario que ya trae el país del huésped ($lookup + $out).
db.hoteles.aggregate([
  { $unwind: "$comentarios" },
  {
    $lookup: {
      from: "huespedes",
      localField: "comentarios.huesped_id",
      foreignField: "_id",
      as: "huesped_info"
    }
  },
  { $unwind: "$huesped_info" },
  {
    $project: {
      _id: 0,
      hotel: "$nombre",
      pais: "$huesped_info.pais",
      score_neto: "$comentarios.score_neto"
    }
  },
  { $out: "comentarios_por_pais" }
]);

// 3.1 Función MAP: clave = país de origen del huésped; valor = score neto
//     del comentario (con un contador para poder promediar)
var mapFunction = function () {
  emit(this.pais, { suma: this.score_neto, conteo: 1 });
};

// 3.2 Función REDUCE: recibe todos los scores de un país y los acumula.
//     Devuelve la misma estructura que emite el map porque MongoDB puede
//     invocar reduce varias veces sobre la misma clave (re-reduce); por eso
//     se acumulan suma y conteo en lugar de promediar promedios.
var reduceFunction = function (pais, valores) {
  var acumulado = { suma: 0, conteo: 0 };
  valores.forEach(function (v) {
    acumulado.suma += v.suma;
    acumulado.conteo += v.conteo;
  });
  return acumulado;
};

// 3.3 Función FINALIZE: índice de satisfacción promedio por nacionalidad
var finalizeFunction = function (pais, valor) {
  return {
    total_comentarios: valor.conteo,
    satisfaccion_promedio: Math.round((valor.suma / valor.conteo) * 100) / 100
  };
};

// 3.4 Ejecución del Map-Reduce
print("\n--- MAP-REDUCE: Índice de satisfacción promedio por país de origen ---");
var resultadoMR = db.runCommand({
  mapReduce: "comentarios_por_pais",
  map: mapFunction,
  reduce: reduceFunction,
  finalize: finalizeFunction,
  out: { inline: 1 }
});

if (resultadoMR.ok !== 1) {
  print("El Map-Reduce falló:");
  printjson(resultadoMR);
} else {
  resultadoMR.results.sort(function (a, b) {
    return b.value.satisfaccion_promedio - a.value.satisfaccion_promedio;
  });
  printjson(resultadoMR.results);
}

// Limpieza de la colección de trabajo
db.comentarios_por_pais.drop();

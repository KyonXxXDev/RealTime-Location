const socket = io()
const map = L.map('map').setView([51.505, -0], 13);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

// Marcador de esta persona (el que comparte)
let myMarker = null;

// Mapa de marcadores de otros usuarios (por si conectan más)
const markers = {};

// Intentar obtener ubicación cada 4 segundos
function startSharing() {
  if (!navigator.geolocation) {
    document.getElementById('status').textContent = 'Geolocalización no soportada';
    return;
  }

  setInterval(() => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        // Enviar al servidor
        socket.emit('send-location', { latitude, longitude });

        // Actualizar mi propio marcador (opcional, para verte a ti mismo)
        if (!myMarker) {
          myMarker = L.marker([latitude, longitude]).addTo(map);
          myMarker.bindPopup('Yo estoy aquí').openPopup();
          map.setView([latitude, longitude], 16);
        } else {
          myMarker.setLatLng([latitude, longitude]);
        }

        document.getElementById('status').textContent = 
          `Ubicación enviada: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
      },
      (err) => {
        document.getElementById('status').textContent = 'Error: ' + err.message;
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
      }
    );
  }, 4000);
}

// Recibir ubicaciones de cualquiera (incluida la tuya propia si quieres)
socket.on('receive-location', (data) => {
  const { id, latitude, longitude } = data;

  if (markers[id]) {
    markers[id].setLatLng([latitude, longitude]);
  } else {
    const marker = L.marker([latitude, longitude]).addTo(map);
    marker.bindPopup(`Usuario ${id.slice(0,6)}...`);
    markers[id] = marker;
  }
});

// Alguien se desconectó → quitar marcador
socket.on('user-disconnected', (id) => {
  if (markers[id]) {
    map.removeLayer(markers[id]);
    delete markers[id];
  }
});

// Iniciar al cargar la página
startSharing();
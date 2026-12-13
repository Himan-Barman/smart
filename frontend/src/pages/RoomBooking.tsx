import React, { useMemo, useState } from 'react';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  BadgeCheck,
  Building2,
  Calendar,
  CalendarCheck,
  CheckCircle,
  Circle,
  Clock,
  DoorOpen,
  Edit3,
  FlaskConical,
  Lock,
  MapPin,
  Mic2,
  Monitor,
  Plus,
  Projector,
  School,
  Theater,
  Trash2,
  Users,
  Wifi,
  Wind,
} from 'lucide-react';
import type { Booking, Room, RoomPayload } from '../types';
import {
  Button,
  ConfirmDialog,
  DatePicker,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Select,
  StatusBadge,
  Textarea,
} from '../components/ui';
import '../styles/room-editor.css';

type ViewMode = 'rooms' | 'bookings';
type BookingStatusFilter = 'all' | Booking['status'];
type BookingTargetRole = NonNullable<Booking['targetRole']>;

type RoomFormState = {
  name: string;
  building: string;
  floor: string;
  type: Room['type'];
  capacity: string;
  amenities: string[];
  available: boolean;
};

type BookingFormState = {
  date: string;
  startTime: string;
  endTime: string;
  purpose: string;
  targetRole: BookingTargetRole;
  targetDepartment: string;
  targetSemester: string;
  targetCourse: string;
};

const roomTypeConfig: Record<Room['type'], { icon: React.ReactNode; label: string }> = {
  classroom: { icon: <School size={13} />, label: 'Classroom' },
  lab: { icon: <FlaskConical size={13} />, label: 'Laboratory' },
  seminar_hall: { icon: <Mic2 size={13} />, label: 'Seminar Hall' },
  auditorium: { icon: <Theater size={13} />, label: 'Auditorium' },
};

const amenityOptions = ['WiFi', 'Projector', 'AC', 'Smart Board', 'Audio System', 'Whiteboard', 'Computer Systems'];

const amenityIcons: Record<string, React.ReactNode> = {
  WiFi: <Wifi size={13} />,
  Projector: <Projector size={13} />,
  AC: <Wind size={13} />,
  'Smart Board': <Monitor size={13} />,
};

const fmtBookingDate = (iso: string): string => {
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const emptyRoomForm: RoomFormState = {
  name: '',
  building: '',
  floor: '',
  type: 'classroom',
  capacity: '',
  amenities: ['WiFi', 'Projector'],
  available: true,
};

const emptyBookingForm = (department = '', role: BookingTargetRole = 'all'): BookingFormState => ({
  date: '',
  startTime: '',
  endTime: '',
  purpose: '',
  targetRole: role,
  targetDepartment: department,
  targetSemester: '',
  targetCourse: '',
});

const toRoomForm = (room: Room): RoomFormState => ({
  name: room.name,
  building: room.building,
  floor: String(room.floor),
  type: room.type,
  capacity: String(room.capacity),
  amenities: room.amenities,
  available: room.available,
});

const RoomBooking: React.FC = () => {
  const {
    rooms,
    bookings,
    departments,
    addBooking,
    approveBooking,
    cancelBooking,
    addRoom,
    updateRoom,
  } = useApp();
  const { currentUser } = useAuth();
  const role = currentUser?.role ?? 'student';
  const isAdmin = role === 'admin';
  const isTeacher = role === 'teacher';
  const canBook = isAdmin || isTeacher;

  const [viewMode, setViewMode] = useState<ViewMode>(role === 'student' ? 'bookings' : 'rooms');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | Room['type']>('all');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<BookingStatusFilter>('all');
  const [floorFilter, setFloorFilter] = useState('all');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [showBookForm, setShowBookForm] = useState(false);

  useBreadcrumbs(
    (() => {
      const defaultView: ViewMode = role === 'student' ? 'bookings' : 'rooms';
      const steps: NavTrailStep[] = [
        {
          label: 'Rooms',
          onClick: () => {
            setViewMode(defaultView);
            setSelectedRoom(null);
            setShowBookForm(false);
            setShowRoomForm(false);
            setFilterType('all');
            setBookingStatusFilter('all');
            setFloorFilter('all');
            setSearch('');
          },
        },
        {
          label: viewMode === 'rooms' ? 'Campus Rooms' : 'Bookings',
          onClick:
            selectedRoom || showBookForm || showRoomForm
              ? () => {
                  setSelectedRoom(null);
                  setShowBookForm(false);
                  setShowRoomForm(false);
                }
              : undefined,
        },
      ];
      if (showRoomForm) {
        steps.push({ label: editingRoom ? `Edit ${editingRoom.name}` : 'Add Room' });
      } else if (selectedRoom && showBookForm) {
        steps.push({ label: `Book ${selectedRoom.name}` });
      } else if (selectedRoom) {
        steps.push({ label: selectedRoom.name });
      }
      return steps;
    })(),
    [role, viewMode, selectedRoom, showBookForm, showRoomForm, editingRoom],
  );

  const [savingRoom, setSavingRoom] = useState(false);
  const [savingBooking, setSavingBooking] = useState(false);
  const [roomError, setRoomError] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [roomForm, setRoomForm] = useState<RoomFormState>(emptyRoomForm);
  const [bookingForm, setBookingForm] = useState<BookingFormState>(() =>
    emptyBookingForm(isTeacher ? currentUser?.department ?? '' : '', isTeacher ? 'student' : 'all'),
  );

  const floors = useMemo(
    () => [...new Set(rooms.map((room) => room.floor))].sort((a, b) => a - b),
    [rooms],
  );

  const courseOptions = useMemo(
    () => [...new Set(departments.map((department) => department.course).filter(Boolean))],
    [departments],
  );

  const selectedDepartment = useMemo(
    () =>
      departments.find(
        (department) =>
          department.name === bookingForm.targetDepartment ||
          department.code === bookingForm.targetDepartment ||
          department.course === bookingForm.targetDepartment,
      ),
    [bookingForm.targetDepartment, departments],
  );

  const semesterOptions = useMemo(() => {
    const total = selectedDepartment?.totalSemesters ?? 8;
    return Array.from({ length: total }, (_, index) => index + 1);
  }, [selectedDepartment]);

  const roomStats = useMemo(() => {
    const availableCount = rooms.filter((room) => room.available).length;
    const totalSeats = rooms.reduce((sum, room) => sum + room.capacity, 0);
    const activeBookings = bookings.filter((booking) => booking.status !== 'cancelled').length;
    const confirmedBookings = bookings.filter((booking) => booking.status === 'confirmed').length;
    const pendingBookings = bookings.filter((booking) => booking.status === 'pending').length;
    const cancelledBookings = bookings.filter((booking) => booking.status === 'cancelled').length;

    return {
      availableCount,
      totalSeats,
      activeBookings,
      confirmedBookings,
      pendingBookings,
      cancelledBookings,
    };
  }, [rooms, bookings]);

  const roomTypeCounts = useMemo(
    () => ({
      all: rooms.length,
      classroom: rooms.filter((r) => r.type === 'classroom').length,
      lab: rooms.filter((r) => r.type === 'lab').length,
      seminar_hall: rooms.filter((r) => r.type === 'seminar_hall').length,
      auditorium: rooms.filter((r) => r.type === 'auditorium').length,
    }),
    [rooms],
  );

  const filteredRooms = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rooms.filter((room) => {
      const matchesSearch =
        !query ||
        room.name.toLowerCase().includes(query) ||
        room.building.toLowerCase().includes(query) ||
        room.amenities.join(' ').toLowerCase().includes(query);
      const matchesType = filterType === 'all' || room.type === filterType;
      const matchesFloor = floorFilter === 'all' || room.floor === Number(floorFilter);
      return matchesSearch && matchesType && matchesFloor;
    });
  }, [rooms, search, filterType, floorFilter]);

  const filteredBookings = useMemo(() => {
    const query = search.trim().toLowerCase();
    return bookings.filter((booking) => {
      const matchesStatus = bookingStatusFilter === 'all' || booking.status === bookingStatusFilter;
      if (!matchesStatus) return false;
      if (!query) return true;
      return [
        booking.roomName,
        booking.bookedBy,
        booking.purpose,
        booking.date,
        booking.startTime,
        booking.endTime,
        booking.targetLabel,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [bookings, search, bookingStatusFilter]);

  const canCancel = (booking: Booking): boolean =>
    role === 'admin' || (role === 'teacher' && booking.bookedById === currentUser?.id);

  const openCreateRoom = () => {
    setEditingRoom(null);
    setRoomForm(emptyRoomForm);
    setRoomError('');
    setShowRoomForm(true);
  };

  const openEditRoom = (room: Room) => {
    setEditingRoom(room);
    setRoomForm(toRoomForm(room));
    setRoomError('');
    setShowRoomForm(true);
  };

  const openBookRoom = (room: Room) => {
    setSelectedRoom(room);
    setBookingForm(emptyBookingForm(isTeacher ? currentUser?.department ?? '' : '', isTeacher ? 'student' : 'all'));
    setBookingError('');
    setShowBookForm(true);
  };

  const toggleAmenity = (amenity: string) => {
    setRoomForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((item) => item !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const submitRoom = async (event: React.FormEvent) => {
    event.preventDefault();
    setRoomError('');

    if (!roomForm.name.trim() || !roomForm.building.trim() || !roomForm.floor || !roomForm.capacity) {
      setRoomError('Room number, building, floor, and capacity are required.');
      return;
    }

    const payload: RoomPayload = {
      name: roomForm.name.trim(),
      building: roomForm.building.trim(),
      floor: Number(roomForm.floor),
      capacity: Number(roomForm.capacity),
      type: roomForm.type,
      amenities: roomForm.amenities,
      available: roomForm.available,
    };

    try {
      setSavingRoom(true);
      if (editingRoom) {
        await updateRoom(editingRoom.id, payload);
      } else {
        await addRoom(payload);
      }
      setShowRoomForm(false);
      setEditingRoom(null);
      setRoomForm(emptyRoomForm);
    } catch (error) {
      setRoomError(error instanceof Error ? error.message : 'Unable to save room.');
    } finally {
      setSavingRoom(false);
    }
  };

  const submitBooking = async (event: React.FormEvent) => {
    event.preventDefault();
    setBookingError('');

    if (!selectedRoom || !currentUser) return;
    if (!bookingForm.date || !bookingForm.startTime || !bookingForm.endTime || !bookingForm.purpose.trim()) {
      setBookingError('Date, time, and purpose are required.');
      return;
    }

    try {
      setSavingBooking(true);
      await addBooking({
        roomId: selectedRoom.id,
        roomName: selectedRoom.name,
        bookedBy: currentUser.name,
        date: bookingForm.date,
        startTime: bookingForm.startTime,
        endTime: bookingForm.endTime,
        purpose: bookingForm.purpose.trim(),
        targetRole: isTeacher ? 'student' : bookingForm.targetRole,
        targetDepartment: bookingForm.targetDepartment.trim() || undefined,
        targetSemester: bookingForm.targetSemester ? Number(bookingForm.targetSemester) : undefined,
        targetCourse: bookingForm.targetCourse.trim() || undefined,
      });

      setShowBookForm(false);
      setSelectedRoom(null);
      setBookingForm(emptyBookingForm(isTeacher ? currentUser.department : '', isTeacher ? 'student' : 'all'));
      setViewMode('bookings');
    } catch (error) {
      setBookingError(error instanceof Error ? error.message : 'Unable to book room.');
    } finally {
      setSavingBooking(false);
    }
  };

  return (
    <div className="page ops-page room-booking-page">
      <section className="ops-hero">
        <div className="ops-hero__top">
          <div className="ops-hero__content">
            <h1>{role === 'student' ? 'Room Schedule & Bookings' : 'Campus Rooms & Bookings'}</h1>
            <p>
              {role === 'student'
                ? 'View confirmed classroom, laboratory, seminar hall, and examination schedules.'
                : 'Inspect room availability, capacities, and amenities or manage departmental bookings.'}
            </p>
          </div>
          <div className="ops-hero__actions">
            {role !== 'student' ? (
              <div className="ops-seg-tabs" role="tablist" aria-label="Room directory mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'rooms'}
                  className={`ops-seg-tab ${viewMode === 'rooms' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('rooms')}
                >
                  <School size={14} aria-hidden="true" />
                  <span>Rooms</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'bookings'}
                  className={`ops-seg-tab ${viewMode === 'bookings' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('bookings')}
                >
                  <Calendar size={14} aria-hidden="true" />
                  <span>Bookings ({bookings.length})</span>
                </button>
              </div>
            ) : null}

            {isAdmin ? (
              <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={openCreateRoom}>
                Add Room
              </Button>
            ) : null}
          </div>
        </div>

        <div className="ops-hero__stats">
          {role === 'student' ? (
            <>
              <div className="ops-stat">
                <div className="ops-stat__icon" aria-hidden="true">
                  <Calendar size={18} />
                </div>
                <div className="ops-stat__copy">
                  <strong>{bookings.length}</strong>
                  <span>Visible Bookings</span>
                </div>
              </div>
              <div className="ops-stat">
                <div className="ops-stat__icon ops-stat__icon--green" aria-hidden="true">
                  <CalendarCheck size={18} />
                </div>
                <div className="ops-stat__copy">
                  <strong>{roomStats.confirmedBookings}</strong>
                  <span>Confirmed Slots</span>
                </div>
              </div>
              <div className="ops-stat">
                <div className="ops-stat__icon ops-stat__icon--amber" aria-hidden="true">
                  <Clock size={18} />
                </div>
                <div className="ops-stat__copy">
                  <strong>{roomStats.pendingBookings}</strong>
                  <span>Pending Approval</span>
                </div>
              </div>
              <div className="ops-stat">
                <div className="ops-stat__icon ops-stat__icon--info" aria-hidden="true">
                  <Building2 size={18} />
                </div>
                <div className="ops-stat__copy">
                  <strong>{rooms.length}</strong>
                  <span>Campus Venues</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="ops-stat">
                <div className="ops-stat__icon" aria-hidden="true">
                  <DoorOpen size={18} />
                </div>
                <div className="ops-stat__copy">
                  <strong>{rooms.length}</strong>
                  <span>Total Rooms</span>
                </div>
              </div>
              <div className="ops-stat">
                <div className="ops-stat__icon ops-stat__icon--green" aria-hidden="true">
                  <CheckCircle size={18} />
                </div>
                <div className="ops-stat__copy">
                  <strong>{roomStats.availableCount}</strong>
                  <span>Available Now</span>
                </div>
              </div>
              <div className="ops-stat">
                <div className="ops-stat__icon ops-stat__icon--info" aria-hidden="true">
                  <Users size={18} />
                </div>
                <div className="ops-stat__copy">
                  <strong>{roomStats.totalSeats}</strong>
                  <span>Total Seating</span>
                </div>
              </div>
              <div className="ops-stat">
                <div className="ops-stat__icon ops-stat__icon--amber" aria-hidden="true">
                  <Calendar size={18} />
                </div>
                <div className="ops-stat__copy">
                  <strong>{roomStats.activeBookings}</strong>
                  <span>Active Bookings</span>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      <div className="ops-toolbar">
        {viewMode === 'rooms' ? (
          <div className="ops-filter-pills" role="group" aria-label="Filter rooms by type">
            {(['all', 'classroom', 'lab', 'seminar_hall', 'auditorium'] as Array<'all' | Room['type']>).map((type) => (
              <button
                key={type}
                type="button"
                className={`ops-pill ${filterType === type ? 'is-active' : ''}`}
                onClick={() => setFilterType(type)}
                aria-pressed={filterType === type}
              >
                {type === 'all' ? (
                  <span>All ({roomTypeCounts.all})</span>
                ) : (
                  <>
                    {roomTypeConfig[type].icon}
                    <span>
                      {roomTypeConfig[type].label} ({roomTypeCounts[type]})
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="ops-filter-pills" role="group" aria-label="Filter bookings by status">
            {(
              [
                { id: 'all', label: `All (${bookings.length})` },
                { id: 'confirmed', label: `Confirmed (${roomStats.confirmedBookings})` },
                { id: 'pending', label: `Pending (${roomStats.pendingBookings})` },
                { id: 'cancelled', label: `Cancelled (${roomStats.cancelledBookings})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                className={`ops-pill ${bookingStatusFilter === item.id ? 'is-active' : ''}`}
                onClick={() => setBookingStatusFilter(item.id)}
                aria-pressed={bookingStatusFilter === item.id}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}

        <div className="ops-toolbar__right">
          {viewMode === 'rooms' ? (
            <div className="ops-select-wrap">
              <Select
                size="sm"
                aria-label="Filter by floor"
                value={floorFilter}
                onChange={(event) => setFloorFilter(event.target.value)}
              >
                <option value="all">All floors</option>
                {floors.map((floor) => (
                  <option key={floor} value={String(floor)}>
                    Floor {floor}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={viewMode === 'rooms' ? 'Search room, block, amenities...' : 'Search bookings, purpose...'}
            ariaLabel="Search rooms or bookings"
            className="ops-search-box"
          />
        </div>
      </div>

      {viewMode === 'rooms' ? (
        filteredRooms.length === 0 ? (
          <div className="ops-empty-card">
            <EmptyState
              icon={<School size={22} />}
              title="No rooms found"
              description="Try adjusting the room type filter, floor selector, or search query."
            />
          </div>
        ) : (
          <div className="rooms-grid">
            {filteredRooms.map((room) => {
              const type = roomTypeConfig[room.type];
              return (
                <article key={room.id} className="room-card">
                  <div className="room-card__header">
                    <span className={`room-card__type room-card__type--${room.type}`}>
                      {type.icon}
                      <span>{type.label}</span>
                    </span>
                    <StatusBadge
                      variant={room.available ? 'success' : 'danger'}
                      label={room.available ? 'Available' : 'Unavailable'}
                      icon={room.available ? <BadgeCheck size={13} /> : <Circle size={11} fill="currentColor" />}
                    />
                  </div>

                  <h4 className="room-card__name">{room.name}</h4>

                  <div className="room-card__info">
                    <span>
                      <Users size={14} aria-hidden="true" />
                      {room.capacity} seats
                    </span>
                    <span>
                      <MapPin size={14} aria-hidden="true" />
                      {room.building} · Floor {room.floor}
                    </span>
                  </div>

                  <div className="room-card__amenities">
                    {room.amenities.map((amenity) => (
                      <span key={amenity} className="amenity-tag">
                        {amenityIcons[amenity] ?? <Building2 size={13} aria-hidden="true" />}
                        <span>{amenity}</span>
                      </span>
                    ))}
                  </div>

                  <div className="room-card__actions">
                    {canBook ? (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={!room.available}
                        onClick={() => openBookRoom(room)}
                      >
                        {room.available ? 'Book Room' : 'Unavailable'}
                      </Button>
                    ) : (
                      <div className="room-card__viewonly">
                        <Lock size={13} aria-hidden="true" />
                        <span>Booking restricted to faculty and admins</span>
                      </div>
                    )}
                    {isAdmin ? (
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Edit3 size={13} />}
                        onClick={() => openEditRoom(room)}
                      >
                        Edit
                      </Button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        <div className="bookings-list">
          {filteredBookings.length === 0 ? (
            <div className="ops-empty-card">
              <EmptyState
                icon={<Calendar size={22} />}
                title="No visible room bookings"
                description="Bookings targeted to your role, department, or semester will appear here."
              />
            </div>
          ) : (
            filteredBookings.map((booking) => (
              <article key={booking.id} className={`booking-card booking-card--${booking.status}`}>
                <div className="booking-card__left">
                  <div className="booking-card__top-row">
                    <span className="booking-card__time">
                      <Clock size={13} aria-hidden="true" />
                      <span>
                        {booking.startTime} – {booking.endTime}
                      </span>
                    </span>
                    <span className="booking-card__date">
                      <Calendar size={13} aria-hidden="true" />
                      <span>{fmtBookingDate(booking.date)}</span>
                    </span>
                  </div>

                  <h4>{booking.purpose}</h4>
                  <p className="booking-card__sub">
                    {booking.roomName} · Reserved by {booking.bookedBy}
                  </p>
                  <span className="booking-card__audience">
                    <Users size={12} aria-hidden="true" />
                    <span>{booking.targetLabel ?? 'All University Members'}</span>
                  </span>
                </div>

                <div className="booking-card__right">
                  <StatusBadge
                    variant={
                      booking.status === 'confirmed'
                        ? 'success'
                        : booking.status === 'pending'
                          ? 'pending'
                          : 'neutral'
                    }
                    label={
                      booking.status === 'confirmed'
                        ? 'Confirmed'
                        : booking.status === 'pending'
                          ? 'Pending'
                          : 'Cancelled'
                    }
                  />
                  {isAdmin && booking.status === 'pending' ? (
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon={<CheckCircle size={14} />}
                      onClick={() => approveBooking(booking.id)}
                    >
                      Approve
                    </Button>
                  ) : null}
                  {booking.status !== 'cancelled' && canCancel(booking) ? (
                    <Button
                      size="sm"
                      variant="destructive"
                      leftIcon={<Trash2 size={14} />}
                      onClick={() => setCancelTarget(booking)}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      <Modal
        open={showRoomForm}
        onClose={() => setShowRoomForm(false)}
        title={editingRoom ? 'Edit Room' : 'Add Room'}
        subtitle="Configure room capacity, location, and available campus amenities"
        icon={<School size={18} />}
        variant="sheet"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowRoomForm(false)}>
              Cancel
            </Button>
            <Button type="submit" form="room-editor-form" variant="primary" loading={savingRoom}>
              {editingRoom ? 'Update Room' : 'Create Room'}
            </Button>
          </>
        }
      >
        <form id="room-editor-form" onSubmit={submitRoom} className="ui-form-stack">
          {roomError ? <div className="ops-form-error">{roomError}</div> : null}
          <div className="room-editor__intro"><span>Campus spaces</span><strong>{editingRoom ? 'Refine this room' : 'Set up a campus room'}</strong><p>Add the essentials first, then choose how this space can be used.</p></div>
          <section className="room-editor__section"><div className="room-editor__section-head"><span>01</span><div><h4>Space identity</h4><p>Name and type help everyone find the right room.</p></div></div>
          <div className="form-row">
            <Input
              label="Room Number / Name"
              required
              value={roomForm.name}
              onChange={(event) => setRoomForm({ ...roomForm, name: event.target.value })}
              placeholder="Lecture Hall A-101"
            />
            <Select
              label="Room Type"
              value={roomForm.type}
              onChange={(event) => setRoomForm({ ...roomForm, type: event.target.value as Room['type'] })}
            >
              <option value="classroom">Classroom · regular teaching</option>
              <option value="lab">Laboratory · practical work</option>
              <option value="seminar_hall">Seminar hall · group events</option>
              <option value="auditorium">Auditorium · large events</option>
            </Select>
          </div>
          </section>
          <section className="room-editor__section"><div className="room-editor__section-head"><span>02</span><div><h4>Location & capacity</h4><p>Keep this information accurate for bookings.</p></div></div>
          <div className="form-row">
            <Input
              label="Building / Block"
              required
              value={roomForm.building}
              onChange={(event) => setRoomForm({ ...roomForm, building: event.target.value })}
              placeholder="Main Academic Block"
            />
            <Input
              label="Floor"
              type="number"
              required
              value={roomForm.floor}
              onChange={(event) => setRoomForm({ ...roomForm, floor: event.target.value })}
              placeholder="1"
            />
          </div>
          <div className="form-row">
            <Input
              label="Capacity"
              type="number"
              min={1}
              required
              value={roomForm.capacity}
              onChange={(event) => setRoomForm({ ...roomForm, capacity: event.target.value })}
              placeholder="60"
            />
            <label className="room-availability-toggle">
              <input
                type="checkbox"
                checked={roomForm.available}
                onChange={(event) => setRoomForm({ ...roomForm, available: event.target.checked })}
              />
              <span className="room-availability-toggle__copy"><strong>Available for booking</strong><small>{roomForm.available ? 'Faculty and admins can reserve this room' : 'New reservations are disabled'}</small></span>
              <span className="room-availability-toggle__switch" aria-hidden="true" />
            </label>
          </div>
          </section>
          <section className="room-editor__section"><div className="room-editor__section-head"><span>03</span><div><h4>Facilities</h4><p>Select what is available in this room.</p></div></div>
          <div className="ui-field">
            <span className="ui-field__label">Amenities</span>
            <div className="room-amenity-picker">
              {amenityOptions.map((amenity) => {
                const selected = roomForm.amenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    className={`ops-pill ${selected ? 'is-active' : ''}`}
                    onClick={() => toggleAmenity(amenity)}
                    aria-pressed={selected}
                  >
                    {amenityIcons[amenity] ?? <Building2 size={13} />}
                    <span>{amenity}</span>
                  </button>
                );
              })}
            </div>
          </div>
          </section>
        </form>
      </Modal>

      <Modal
        open={Boolean(showBookForm && selectedRoom)}
        onClose={() => setShowBookForm(false)}
        title={selectedRoom ? `Book ${selectedRoom.name}` : 'Book Room'}
        subtitle="Schedule room reservation for a class, lab, seminar, or examination"
        icon={<Calendar size={18} />}
        variant="sheet"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowBookForm(false)}>
              Cancel
            </Button>
            <Button type="submit" form="room-booking-form" variant="primary" loading={savingBooking}>
              Confirm Booking
            </Button>
          </>
        }
      >
        <form id="room-booking-form" onSubmit={submitBooking} className="ui-form-stack">
          {bookingError ? <div className="ops-form-error">{bookingError}</div> : null}
          <div className="room-editor__intro"><span>Room reservation</span><strong>{selectedRoom?.name}</strong><p>Choose when the room is needed and who the booking is for.</p></div>
          <section className="room-editor__section"><div className="room-editor__section-head"><span>01</span><div><h4>Reservation details</h4><p>Describe the use and select a time slot.</p></div></div>
          <Textarea
            label="Purpose"
            required
            value={bookingForm.purpose}
            onChange={(event) => setBookingForm({ ...bookingForm, purpose: event.target.value })}
            placeholder="Class, lab session, meeting, exam, event..."
            rows={3}
          />
          <div className="form-row">
            <DatePicker
              label="Date"
              required
              value={bookingForm.date}
              onChange={(event) => setBookingForm({ ...bookingForm, date: event.target.value })}
            />
            <div className="room-editor__date-note"><CalendarCheck size={18}/><span>Choose a future date and confirm that the room is free during the requested time.</span></div>
          </div>
          <div className="form-row">
            <Input
              label="Start Time"
              type="time"
              required
              value={bookingForm.startTime}
              onChange={(event) => setBookingForm({ ...bookingForm, startTime: event.target.value })}
            />
            <Input
              label="End Time"
              type="time"
              required
              value={bookingForm.endTime}
              onChange={(event) => setBookingForm({ ...bookingForm, endTime: event.target.value })}
            />
          </div>
          </section>
          <section className="room-editor__section"><div className="room-editor__section-head"><span>02</span><div><h4>Booking audience</h4><p>Direct the reservation to the right campus group.</p></div></div>
          <Select
            label="Audience"
            value={bookingForm.targetRole}
            onChange={(event) => setBookingForm({ ...bookingForm, targetRole: event.target.value as BookingTargetRole })}
            disabled={isTeacher}
          >
            <option value="all">All users</option>
            <option value="student">Students</option>
            <option value="teacher">Faculty</option>
            {isAdmin ? <option value="admin">Administrators</option> : null}
          </Select>
          <div className="form-row">
            {isTeacher ? (
              <Input label="Department" value={currentUser?.department ?? ''} disabled />
            ) : (
              <Select
                label="Department"
                value={bookingForm.targetDepartment}
                onChange={(event) =>
                  setBookingForm({ ...bookingForm, targetDepartment: event.target.value, targetSemester: '' })
                }
              >
                <option value="">All departments</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.name}>
                    {department.name}
                  </option>
                ))}
              </Select>
            )}
            <Select
              label="Semester"
              value={bookingForm.targetSemester}
              onChange={(event) => setBookingForm({ ...bookingForm, targetSemester: event.target.value })}
            >
              <option value="">All semesters</option>
              {semesterOptions.map((semester) => (
                <option key={semester} value={String(semester)}>
                  Semester {semester}
                </option>
              ))}
            </Select>
          </div>
          <Select
            label="Course"
            value={bookingForm.targetCourse}
            onChange={(event) => setBookingForm({ ...bookingForm, targetCourse: event.target.value })}
          >
            <option value="">All courses</option>
            {courseOptions.map((course) => (
              <option key={course} value={course}>
                {course}
              </option>
            ))}
          </Select>
          </section>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) cancelBooking(cancelTarget.id);
          setCancelTarget(null);
        }}
        title="Cancel Room Booking"
        description={
          cancelTarget
            ? `Cancel reservation for ${cancelTarget.roomName} on ${fmtBookingDate(cancelTarget.date)} (${cancelTarget.startTime}–${cancelTarget.endTime})?`
            : ''
        }
        confirmLabel="Cancel Booking"
        tone="danger"
      />
    </div>
  );
};

export default RoomBooking;

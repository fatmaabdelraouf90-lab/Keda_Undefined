package com.hospital.backend.seed;

import com.hospital.backend.model.*;
import com.hospital.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final String PASSWORD = "123456";   // same password for all test accounts

    @Autowired private UserRepository userRepository;
    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private PatientRepository patientRepository;
    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private MedicalRecordRepository medicalRecordRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    // runs once when the app starts
    @Override
    public void run(String... args) {
        if (userRepository.existsByEmail("admin@hospital.com")) {
            System.out.println("Seed: data already exists, skipping.");
            return;
        }

        createUser("Hospital Admin", "admin@hospital.com", "01000000001", Role.ADMIN);
        List<Department> departments = createDepartments();
        List<Doctor> doctors = createDoctors(departments);
        List<Patient> patients = createPatients();
        List<Appointment> appointments = createAppointments(doctors, patients);
        createMedicalRecords(appointments);

        System.out.println("Seed: test data created. Password for all accounts: " + PASSWORD);
    }

    // ---------- helper: create and save one account ----------
    private User createUser(String name, String email, String phone, Role role) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPhone(phone);
        user.setRole(role);
        user.setPassword(passwordEncoder.encode(PASSWORD));
        return userRepository.save(user);
    }

    // ---------- 5 departments ----------
    private List<Department> createDepartments() {
        String[][] data = {
                // name, description, icon
                {"Cardiology", "Heart and blood vessel care", "heart"},
                {"Neurology", "Brain and nervous system care", "brain"},
                {"Pediatrics", "Medical care for children", "baby"},
                {"Orthopedics", "Bones, joints and muscles", "bone"},
                {"Dermatology", "Skin, hair and nails", "skin"}
        };

        List<Department> list = new ArrayList<>();
        for (String[] d : data) {
            Department department = new Department();
            department.setName(d[0]);
            department.setDescription(d[1]);
            department.setIcon(d[2]);
            list.add(departmentRepository.save(department));
        }
        return list;
    }

    // ---------- 6 doctors (each = User with role DOCTOR + Doctor profile) ----------
    private List<Doctor> createDoctors(List<Department> departments) {
        String[][] data = {
                // name, specialty, department number (0 = Cardiology ... 4 = Dermatology)
                {"Dr. Ahmed Hassan", "Cardiologist", "0"},
                {"Dr. Sara Mahmoud", "Neurologist", "1"},
                {"Dr. Omar Khaled", "Pediatrician", "2"},
                {"Dr. Mona Adel", "Orthopedic Surgeon", "3"},
                {"Dr. Youssef Ali", "Dermatologist", "4"},
                {"Dr. Nour Samir", "Cardiologist", "0"}
        };

        List<Doctor> list = new ArrayList<>();
        for (int i = 0; i < data.length; i++) {
            User user = createUser(data[i][0], "doctor" + (i + 1) + "@hospital.com", "0101000000" + (i + 1), Role.DOCTOR);

            Doctor doctor = new Doctor();
            doctor.setUser(user);
            doctor.setDepartment(departments.get(Integer.parseInt(data[i][2])));
            doctor.setSpecialty(data[i][1]);
            doctor.setBio(data[i][0] + " is an experienced " + data[i][1].toLowerCase() + ".");
            doctor.setExperienceYears(5 + i * 2);
            doctor.setFee(300 + i * 50);
            doctor.setWorkDays("SUN,MON,TUE,WED,THU");
            doctor.setStartTime(LocalTime.of(9, 0));
            doctor.setEndTime(LocalTime.of(15, 0));
            doctor.setSlotMinutes(30);
            list.add(doctorRepository.save(doctor));
        }
        return list;
    }

    // ---------- 10 patients (each = User with role PATIENT + Patient profile) ----------
    private List<Patient> createPatients() {
        String[] names = {"Ali Mostafa", "Hoda Ibrahim", "Hassan Tarek", "Dina Saad", "Karim Nabil",
                          "Laila Fouad", "Mahmoud Emad", "Salma Yasser", "Tamer Hany", "Rana Wael"};
        String[] bloodTypes = {"A+", "B+", "O+", "AB+", "A-", "O-", "B-", "AB-", "O+", "A+"};

        List<Patient> list = new ArrayList<>();
        for (int i = 0; i < names.length; i++) {
            User user = createUser(names[i], "patient" + (i + 1) + "@hospital.com", "0111000000" + i, Role.PATIENT);

            Patient patient = new Patient();
            patient.setUser(user);
            patient.setDateOfBirth(LocalDate.of(1980 + i * 2, i + 1, 10));
            patient.setGender(i % 2 == 0 ? "MALE" : "FEMALE");
            patient.setBloodType(bloodTypes[i]);
            patient.setAddress("Cairo, Egypt");
            patient.setEmergencyContact("0122000000" + i);
            list.add(patientRepository.save(patient));
        }
        return list;
    }

    // ---------- 20 appointments: 8 in the past, 12 in the future ----------
    private List<Appointment> createAppointments(List<Doctor> doctors, List<Patient> patients) {
        String[] reasons = {"Regular check-up", "Headache", "Follow-up visit", "Chest pain", "Skin rash"};

        List<Appointment> list = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            LocalDate date = LocalDate.now().plusDays(i - 8);

            // doctors don't work on Friday and Saturday -> move to Sunday
            while (date.getDayOfWeek() == DayOfWeek.FRIDAY || date.getDayOfWeek() == DayOfWeek.SATURDAY) {
                date = date.plusDays(1);
            }

            Appointment appointment = new Appointment();
            appointment.setDoctor(doctors.get(i % doctors.size()));
            appointment.setPatient(patients.get(i % patients.size()));
            appointment.setDate(date);
            appointment.setTime(LocalTime.of(9, 0).plusMinutes((i % 6) * 30));   // 09:00, 09:30, ... 11:30
            appointment.setReason(reasons[i % reasons.length]);
            appointment.setCreatedBy(i % 5 == 0 ? CreatedBy.ADMIN : CreatedBy.PATIENT);

            if (i < 8) {   // past
                appointment.setStatus(i % 4 == 0 ? AppointmentStatus.CANCELLED : AppointmentStatus.COMPLETED);
            } else {       // future
                appointment.setStatus(i % 2 == 0 ? AppointmentStatus.CONFIRMED : AppointmentStatus.PENDING);
            }

            list.add(appointmentRepository.save(appointment));
        }
        return list;
    }

    // ---------- 5 medical records (for completed appointments) ----------
    private void createMedicalRecords(List<Appointment> appointments) {
        String[] diagnoses = {"Mild hypertension", "Tension headache", "Common cold", "Muscle strain", "Allergic dermatitis"};

        int created = 0;
        for (Appointment appointment : appointments) {
            if (created == 5) break;
            if (appointment.getStatus() != AppointmentStatus.COMPLETED) continue;

            MedicalRecord record = new MedicalRecord();
            record.setPatient(appointment.getPatient());
            record.setDoctor(appointment.getDoctor());
            record.setAppointment(appointment);
            record.setDiagnosis(diagnoses[created]);
            record.setNotes("Rest well and drink plenty of water.");

            PrescriptionItem item = new PrescriptionItem();
            item.setDrug("Paracetamol 500mg");
            item.setDose("1 tablet every 8 hours");
            item.setDuration("5 days");
            record.getPrescription().add(item);

            medicalRecordRepository.save(record);
            created++;
        }
    }
}

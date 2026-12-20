package com.hotel.reservation.service;

import com.hotel.reservation.dto.GuestDto;
import com.hotel.reservation.entity.Guest;
import com.hotel.reservation.exception.BusinessRuleException;
import com.hotel.reservation.exception.ResourceNotFoundException;
import com.hotel.reservation.repository.GuestRepository;
import com.hotel.reservation.repository.ReservationRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class GuestService {

    private final GuestRepository guestRepository;
    private final ReservationRepository reservationRepository;

    public GuestService(GuestRepository guestRepository, ReservationRepository reservationRepository) {
        this.guestRepository = guestRepository;
        this.reservationRepository = reservationRepository;
    }

    @Transactional(readOnly = true)
    public List<GuestDto> getAll(String query) {
        List<Guest> list = (query != null && !query.isBlank())
                ? guestRepository.search(query.trim())
                : guestRepository.findAll(Sort.by(Sort.Direction.ASC, "fullName"));
        return list.stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public GuestDto getById(Long id) {
        return toDto(findEntity(id));
    }

    public GuestDto create(GuestDto dto) {
        String guestCode = (dto.getGuestCode() == null || dto.getGuestCode().isBlank())
                ? generateGuestCode()
                : dto.getGuestCode().trim().toUpperCase();
        String email = dto.getEmail().trim().toLowerCase();
        String identityRef = dto.getIdentityReference().trim().toUpperCase();

        if (guestRepository.existsByGuestCodeIgnoreCase(guestCode)) {
            throw new BusinessRuleException("Guest code '" + guestCode + "' already exists.", HttpStatus.CONFLICT);
        }
        if (guestRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleException("Guest email '" + email + "' is already registered.", HttpStatus.CONFLICT);
        }
        if (guestRepository.existsByIdentityReferenceIgnoreCase(identityRef)) {
            throw new BusinessRuleException("Identity reference '" + identityRef + "' is already registered.", HttpStatus.CONFLICT);
        }

        Guest guest = new Guest();
        guest.setGuestCode(guestCode);
        guest.setFullName(dto.getFullName().trim());
        guest.setPhone(dto.getPhone().trim());
        guest.setEmail(email);
        guest.setAddress(dto.getAddress().trim());
        guest.setIdentityType(dto.getIdentityType().trim().toUpperCase());
        guest.setIdentityReference(identityRef);
        return toDto(guestRepository.save(guest));
    }

    public GuestDto update(Long id, GuestDto dto) {
        Guest guest = findEntity(id);
        String guestCode = (dto.getGuestCode() == null || dto.getGuestCode().isBlank())
                ? guest.getGuestCode()
                : dto.getGuestCode().trim().toUpperCase();
        String email = dto.getEmail().trim().toLowerCase();
        String identityRef = dto.getIdentityReference().trim().toUpperCase();

        if (guestRepository.existsByGuestCodeIgnoreCaseAndGuestIdNot(guestCode, id)) {
            throw new BusinessRuleException("Guest code '" + guestCode + "' already exists.", HttpStatus.CONFLICT);
        }
        if (guestRepository.existsByEmailIgnoreCaseAndGuestIdNot(email, id)) {
            throw new BusinessRuleException("Guest email '" + email + "' is already registered.", HttpStatus.CONFLICT);
        }
        if (guestRepository.existsByIdentityReferenceIgnoreCaseAndGuestIdNot(identityRef, id)) {
            throw new BusinessRuleException("Identity reference '" + identityRef + "' is already registered.", HttpStatus.CONFLICT);
        }

        guest.setGuestCode(guestCode);
        guest.setFullName(dto.getFullName().trim());
        guest.setPhone(dto.getPhone().trim());
        guest.setEmail(email);
        guest.setAddress(dto.getAddress().trim());
        guest.setIdentityType(dto.getIdentityType().trim().toUpperCase());
        guest.setIdentityReference(identityRef);
        return toDto(guestRepository.save(guest));
    }

    public void delete(Long id) {
        Guest guest = findEntity(id);
        if (reservationRepository.existsByGuestGuestId(id)) {
            throw new BusinessRuleException(
                    "Cannot delete guest '" + guest.getFullName() + "' because reservations exist for this guest.",
                    HttpStatus.CONFLICT
            );
        }
        guestRepository.delete(guest);
    }

    @Transactional(readOnly = true)
    public Guest findEntity(Long id) {
        return guestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Guest not found with id: " + id));
    }

    public GuestDto toDto(Guest guest) {
        GuestDto dto = new GuestDto();
        dto.setGuestId(guest.getGuestId());
        dto.setGuestCode(guest.getGuestCode());
        dto.setFullName(guest.getFullName());
        dto.setPhone(guest.getPhone());
        dto.setEmail(guest.getEmail());
        dto.setAddress(guest.getAddress());
        dto.setIdentityType(guest.getIdentityType());
        dto.setIdentityReference(guest.getIdentityReference());
        return dto;
    }

    private String generateGuestCode() {
        String candidate;
        do {
            candidate = "GST-" + UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        } while (guestRepository.existsByGuestCodeIgnoreCase(candidate));
        return candidate;
    }
}

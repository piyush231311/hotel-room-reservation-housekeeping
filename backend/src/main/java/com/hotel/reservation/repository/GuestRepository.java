package com.hotel.reservation.repository;

import com.hotel.reservation.entity.Guest;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GuestRepository extends JpaRepository<Guest, Long> {

    boolean existsByGuestCodeIgnoreCase(String guestCode);

    boolean existsByGuestCodeIgnoreCaseAndGuestIdNot(String guestCode, Long guestId);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndGuestIdNot(String email, Long guestId);

    boolean existsByIdentityReferenceIgnoreCase(String identityReference);

    boolean existsByIdentityReferenceIgnoreCaseAndGuestIdNot(String identityReference, Long guestId);

    @Query("SELECT g FROM Guest g WHERE " +
           "LOWER(g.guestCode) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(g.fullName) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(g.phone) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(g.email) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(g.identityReference) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "ORDER BY g.fullName ASC")
    List<Guest> search(@Param("q") String query);
}

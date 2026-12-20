package com.hotel.reservation.repository;

import com.hotel.reservation.entity.RoomType;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoomTypeRepository extends JpaRepository<RoomType, Long> {

    boolean existsByTypeNameIgnoreCase(String typeName);

    boolean existsByTypeNameIgnoreCaseAndRoomTypeIdNot(String typeName, Long roomTypeId);

    @Query("SELECT rt FROM RoomType rt WHERE " +
           "LOWER(rt.typeName) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(COALESCE(rt.description, '')) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "ORDER BY rt.typeName ASC")
    List<RoomType> search(@Param("q") String query);
}

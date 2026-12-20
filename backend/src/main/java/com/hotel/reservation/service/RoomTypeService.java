package com.hotel.reservation.service;

import com.hotel.reservation.dto.RoomTypeDto;
import com.hotel.reservation.entity.RoomType;
import com.hotel.reservation.exception.BusinessRuleException;
import com.hotel.reservation.exception.ResourceNotFoundException;
import com.hotel.reservation.repository.RoomRepository;
import com.hotel.reservation.repository.RoomTypeRepository;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class RoomTypeService {

    private final RoomTypeRepository roomTypeRepository;
    private final RoomRepository roomRepository;

    public RoomTypeService(RoomTypeRepository roomTypeRepository, RoomRepository roomRepository) {
        this.roomTypeRepository = roomTypeRepository;
        this.roomRepository = roomRepository;
    }

    @Transactional(readOnly = true)
    public List<RoomTypeDto> getAll(String query) {
        List<RoomType> list = (query != null && !query.isBlank())
                ? roomTypeRepository.search(query.trim())
                : roomTypeRepository.findAll(Sort.by(Sort.Direction.ASC, "typeName"));
        return list.stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public RoomTypeDto getById(Long id) {
        return toDto(findEntity(id));
    }

    public RoomTypeDto create(RoomTypeDto dto) {
        String name = dto.getTypeName().trim();
        if (roomTypeRepository.existsByTypeNameIgnoreCase(name)) {
            throw new BusinessRuleException("Room type '" + name + "' already exists.", HttpStatus.CONFLICT);
        }
        RoomType entity = new RoomType();
        entity.setTypeName(name);
        entity.setDescription(trimToNull(dto.getDescription()));
        entity.setBaseRate(dto.getBaseRate());
        entity.setMaxOccupancy(dto.getMaxOccupancy());
        return toDto(roomTypeRepository.save(entity));
    }

    public RoomTypeDto update(Long id, RoomTypeDto dto) {
        RoomType entity = findEntity(id);
        String name = dto.getTypeName().trim();
        if (roomTypeRepository.existsByTypeNameIgnoreCaseAndRoomTypeIdNot(name, id)) {
            throw new BusinessRuleException("Room type '" + name + "' already exists.", HttpStatus.CONFLICT);
        }
        entity.setTypeName(name);
        entity.setDescription(trimToNull(dto.getDescription()));
        entity.setBaseRate(dto.getBaseRate());
        entity.setMaxOccupancy(dto.getMaxOccupancy());
        return toDto(roomTypeRepository.save(entity));
    }

    public void delete(Long id) {
        RoomType entity = findEntity(id);
        if (roomRepository.existsByRoomTypeRoomTypeId(id)) {
            throw new BusinessRuleException(
                    "Cannot delete room type '" + entity.getTypeName() + "' because rooms are assigned to it.",
                    HttpStatus.CONFLICT
            );
        }
        roomTypeRepository.delete(entity);
    }

    @Transactional(readOnly = true)
    public RoomType findEntity(Long id) {
        return roomTypeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Room type not found with id: " + id));
    }

    public RoomTypeDto toDto(RoomType entity) {
        RoomTypeDto dto = new RoomTypeDto();
        dto.setRoomTypeId(entity.getRoomTypeId());
        dto.setTypeName(entity.getTypeName());
        dto.setDescription(entity.getDescription());
        dto.setBaseRate(entity.getBaseRate());
        dto.setMaxOccupancy(entity.getMaxOccupancy());
        return dto;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}

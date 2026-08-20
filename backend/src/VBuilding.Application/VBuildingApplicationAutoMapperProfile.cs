using AutoMapper;
using VBuilding.Buildings;
using VBuilding.Buildings.Dtos;
using VBuilding.Pets;
using VBuilding.Residents;
using VBuilding.Residents.Dtos;
using VBuilding.Vehicles;
using VBuilding.Vehicles.Dtos;

namespace VBuilding;

public class VBuildingApplicationAutoMapperProfile : Profile
{
    public VBuildingApplicationAutoMapperProfile()
    {
        CreateMap<Building, BuildingDto>()
            .ForMember(d => d.ApartmentCount, o => o.Ignore());

        CreateMap<Apartment, ApartmentDto>()
            .ForMember(d => d.BuildingName, o => o.Ignore())
            .ForMember(d => d.FloorName, o => o.Ignore())
            .ForMember(d => d.Level, o => o.Ignore())
            .ForMember(d => d.ResidentCount, o => o.Ignore())
            .ForMember(d => d.VehicleCount, o => o.Ignore())
            .ForMember(d => d.PrimaryContactName, o => o.Ignore())
            .ForMember(d => d.PrimaryContactPhone, o => o.Ignore());

        CreateMap<ApartmentDto, ApartmentDetailDto>()
            .ForMember(d => d.Residents, o => o.Ignore())
            .ForMember(d => d.Vehicles, o => o.Ignore())
            .ForMember(d => d.Pets, o => o.Ignore());

        CreateMap<Resident, ResidentDto>()
            .ForMember(d => d.ApartmentCode, o => o.Ignore())
            .ForMember(d => d.BuildingId, o => o.Ignore())
            .ForMember(d => d.BuildingName, o => o.Ignore())
            .ForMember(d => d.UserName, o => o.Ignore());

        CreateMap<Vehicle, VehicleDto>()
            .ForMember(d => d.ApartmentCode, o => o.Ignore())
            .ForMember(d => d.ResidentName, o => o.Ignore());

        CreateMap<Pet, PetDto>();
    }
}
